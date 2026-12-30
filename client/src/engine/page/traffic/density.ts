import { vectorLength } from '../../shared/math/vector-length.ts';
import { lanesPerDirection } from './lanes.ts';
import { roadMidPoint, usageAround } from '../../shared/traffic/density.ts';
import type { City } from '../../shared/city/decode.ts';
import type { Road } from '../../shared/city/decode/roads-and-water.ts';
import type { Sky } from '../render/time-of-day.ts';

const METERS_PER_CAR = [150, 150, 190, 480];

const METERS_PER_WALKER = [400, 58, 70, 125, 42];

export const MAX_CARS = 80;

export const MAX_WALKERS = 110;

const crowdDamping = {
  night: 0.27,
  man: {
    win: 0.62,
    wet: 0.5,
  },
  car: {
    win: 0.85,
    wet: 0.9,
  },
};

const busyStreetBoost: Record<string, number> = {
  'Невский проспект': 2.5,
  'Малая Садовая улица': 2.4,
  'Большая Конюшенная улица': 1.5,
  'улица Рубинштейна': 1.8,
  'Садовая улица': 1.3,
  'Большой проспект П.С.': 1.4,
  'Дворцовая площадь': 1.5,
  'Владимирский проспект': 1.4,
  'Литейный проспект': 1.3,
  'Лиговский проспект': 1.3,
  'Думская улица': 1.5,
  'Каменноостровский проспект': 1.25,
};

const busynessAt = (city: City, x: number, y: number) => {
  const mix = usageAround(city, x, y);
  return (
    Math.max(0.035, Math.min(1, mix.pop / 1.5)) *
    (0.62 + 0.38 * Math.min(1, mix.center * 1.25)) *
    (1 - 0.86 * Math.min(1, mix.industrial * 1.5))
  );
};

const roadActivity = (city: City, road: Road) => {
  if (road.activity) {
    return road.activity;
  }
  const [x, y] = roadMidPoint(road);
  const streetName = road.nameIndex ? city.names[road.nameIndex - 1] : '';
  return (road.activity = {
    busyness: busynessAt(city, x, y),
    b: busyStreetBoost[streetName] || 1,
    embankmentFactor: /набережная/i.test(streetName) ? 0.42 : 1,
    industrial: usageAround(city, x, y).industrial,
  });
};

export const carWeight = (city: City, road: Road) => {
  const activity = roadActivity(city, road);
  return (
    ((lanesPerDirection(road) * (road.isOneWay ? 1 : 2)) / METERS_PER_CAR[road.roadClass]) *
    (0.55 + 0.45 * Math.min(1, activity.busyness * 1.3)) *
    (1 - 0.5 * Math.min(1, activity.industrial * 1.4))
  );
};

export const walkerWeight = (city: City, road: Road) => {
  if (road.roadClass < 1 || road.roadClass > 4) {
    return 0;
  }
  const activity = roadActivity(city, road);
  return road.roadClass == 4
    ? (2 / METERS_PER_WALKER[4]) * Math.max(0.2, Math.min(0.34, activity.busyness))
    : (2 / METERS_PER_WALKER[road.roadClass]) *
        Math.max(activity.busyness, activity.industrial < 0.35 ? 0.3 : 0) *
        activity.b *
        activity.embankmentFactor;
};

/** место появления: дорога, участок, расстояние вдоль него, x, y */
type SpawnPick = [road: Road, segment: number, along: number, x: number, y: number];

type RoadWeight = (road: Road) => number;

interface SamplerBuffers {
  r: Road[];
  a: Float64Array;
}

/** таблица случайных мест появления */
export interface SpawnField {
  total: number;
  segmentCount: number;
  buffers: SamplerBuffers;
  pick: () => SpawnPick | null;
}

/** порциями строит таблицу случайных мест появления */
function* buildSpawnSampler(roads: Iterable<Road>, x: number, y: number, radius: number, weightOf: RoadWeight, nearRadius: number | undefined, buffers: SamplerBuffers): Generator<undefined, SpawnField> {
  const segmentRoads = buffers.r;
  segmentRoads.length = 0;
  let table = buffers.a;
  let offset = 0;
  let total = 0;
  for (const road of roads) {
    yield;
    const weight = weightOf(road);
    if (!weight) {
      continue;
    }
    const points = road.points;
    for (let i = 0; i < points.length - 2; i += 2) {
      const dx = points[i + 2] - points[i];
      const dy = points[i + 3] - points[i + 1];
      const segmentLength = vectorLength(dx, dy);
      const pieces = Math.ceil(segmentLength / 16) || 1;
      for (let k = 0; k < pieces; k++) {
        const t = (k + 0.5) / pieces;
        const px = points[i] + dx * t;
        const py = points[i + 1] + dy * t;
        if (!((px - x) ** 2 + (py - y) ** 2 > (road.roadClass == 4 ? 18000 : radius * radius))) {
          total +=
            (segmentLength / pieces) * weight * (nearRadius ? ((px - x) ** 2 + (py - y) ** 2 < nearRadius * nearRadius ? 1.7 : 0.42) : 1);
          if (offset + 8 > table.length) {
            const grown = new Float64Array(table.length * 2);
            grown.set(table);
            table = buffers.a = grown;
          }
          segmentRoads.push(road);
          table[offset] = total;
          table[offset + 1] = i / 2;
          table[offset + 2] = (segmentLength * k) / pieces;
          table[offset + 3] = segmentLength / pieces;
          table[offset + 4] = points[i] + (dx * k) / pieces;
          table[offset + 5] = points[i + 1] + (dy * k) / pieces;
          table[offset + 6] = dx / pieces;
          table[offset + 7] = dy / pieces;
          offset += 8;
        }
      }
    }
  }
  return {
    total,
    segmentCount: segmentRoads.length,
    buffers,
    pick() {
      const target = Math.random() * total;
      let low = 0;
      let high = segmentRoads.length - 1;
      if (high < 0) {
        return null;
      }
      for (; low < high;) {
        const mid = (low + high) >> 1;
        if (table[mid * 8] < target) {
          low = mid + 1;
        } else {
          high = mid;
        }
      }
      const offset = low * 8;
      const u = Math.random();
      return [
        segmentRoads[low],
        table[offset + 1],
        table[offset + 2] + table[offset + 3] * u,
        table[offset + 4] + table[offset + 6] * u,
        table[offset + 5] + table[offset + 7] * u,
      ];
    },
  };
}

/** пересчитывает раз в секунду таблицу мест появления */
export function createSpawnSampler(radius: number, weightOf: RoadWeight, nearRadius?: number) {
  let current: SpawnField | null = null;
  let job: ReturnType<typeof buildSpawnSampler> | null = null;
  let timer = 0;
  const buffers: SamplerBuffers[] = [0, 1].map(() => ({
    r: [],
    a: new Float64Array(2048),
  }));
  const updateSampler = (dt: number, roads: Iterable<Road>, x: number, y: number, budgetMs = 2) => {
    if (!job && ((timer -= dt) < 0 || !current)) {
      timer = 1;
      job = buildSpawnSampler(
        roads,
        x,
        y,
        radius,
        weightOf,
        nearRadius,
        current && current.buffers === buffers[0] ? buffers[1] : buffers[0],
      );
    }
    for (const startTime = performance.now(); job && performance.now() - startTime < budgetMs;) {
      const step = job.next();
      if (step.done) {
        current = step.value;
        job = null;
      }
    }
    return current;
  };
  updateSampler.reset = () => {
    current = job = null;
  };
  return updateSampler;
}

export const crowdFactor = (kind: 'man' | 'car', conditions: Pick<Sky, 'night'> & Partial<Sky>) =>
  (1 - (1 - crowdDamping.night) * Math.min(1, conditions.night)) *
  (1 - (1 - crowdDamping[kind].win) * Math.min(1, conditions.win || 0)) *
  (1 - (1 - crowdDamping[kind].wet) * Math.min(1, (conditions.wet || 0) * 1.6));
