import { vectorLength } from '../../shared/math/vector-length.ts';
import { CITY_MIN_X, CITY_MIN_Y, TILE_COLUMNS, TILE_SIZE, hash01 } from '../../shared/city/grid.ts';
import { isOnBridgeApproach, tileTouchesBridgeApproach } from '../landmarks/nevsky-bridge.ts';
import { workerCityState } from '../tiles/worker-city.ts';
import { nearestRoad, roadSegmentsAt } from '../tiles/tile-geometry.ts';
import { collectNearbySegments, isNearPath, probeCrossingRoads } from '../geometry/roads.ts';
import { buildingHits, isInPond } from '../tiles/ground-mask.ts';
import { isPointInRings } from '../geometry/facades.ts';
import type { Road } from '../../shared/city/decode/roads-and-water.ts';

/** ближайший отрезок не дальше maxDistance */
export type SegmentProbe = ReturnType<typeof indexSegments>;

/** сетка отрезков для быстрого поиска ближайшего */
export const indexSegments = (segments: number[]) => {
  const grid = new Map<number, number[]>();
  const empty: number[] = [];
  for (let i = 0; i < segments.length; i += 6) {
    const reach = segments[i + 4] + 3;
    const segment = segments.slice(i, i + 6);
    const segmentLength = vectorLength(segment[2] - segment[0], segment[3] - segment[1]);
    const steps = Math.ceil(segmentLength / 16) || 1;
    const cells = new Set<number>();
    for (let k = 0; k <= steps; k++) {
      const x = segment[0] + ((segment[2] - segment[0]) * k) / steps;
      const y = segment[1] + ((segment[3] - segment[1]) * k) / steps;
      for (let gx = Math.floor((x - reach - 8) / 32); gx <= Math.floor((x + reach + 8) / 32); gx++) {
        for (let gy = Math.floor((y - reach - 8) / 32); gy <= Math.floor((y + reach + 8) / 32); gy++) {
          cells.add(gx * 4096 + gy);
        }
      }
    }
    for (const key of cells) {
      const cell = grid.get(key);
      if (cell) {
        cell.push(...segment);
      } else {
        grid.set(key, segment.slice());
      }
    }
  }
  return (x: number, y: number, maxDistance: number) => nearestRoad(grid.get(Math.floor(x / 32) * 4096 + Math.floor(y / 32)) || empty, x, y, maxDistance);
};

const lampSpotsByTile = new Map<number, number[]>();

const RAILING_ZONES = [
  [583, -430, 30, [156, 128, 116], -1],
  [-385, -820, 62, [18, 74, 150], 1],
  [-27, -670, 42, [72, 14, 18], 1],
  [215, -317, 40, [20, 40, 34], 1],
  [195, 112, 34, [24, 46, 38], 0],
  [1538, -646, 50, [70, 92, 80], 0],
] satisfies [number, number, number, number[], number][];

const DEFAULT_RAILING: RailingStyle = [[40, 46, 44], 0];

/** цвет ограды и вид узора */
export type RailingStyle = [color: number[], pattern: number];

export const railingStyleAt = (x: number, y: number): RailingStyle => {
  for (const zone of RAILING_ZONES) {
    if (Math.abs(x - zone[0]) < zone[2] && Math.abs(y - zone[1]) < zone[2]) {
      return [zone[3], zone[4]];
    }
  }
  return DEFAULT_RAILING;
};

export const isNearMoikaRoad = (roads: Road[], x: number, y: number) =>
  roads.some(
    (road) =>
      /реки Мойки/.test(workerCityState.workerCity.names[road.nameIndex - 1] || '') &&
      road.points.some((coord: number, i: number) => {
        if (i & 1 || (i + 3 >= road.points.length + 1 && i)) {
          return false;
        }
        const path = road.points;
        const dx = path[i + 2] - coord;
        const dy = path[i + 3] - path[i + 1];
        const t = Math.max(0, Math.min(1, ((x - coord) * dx + (y - path[i + 1]) * dy) / (dx * dx + dy * dy || 1)));
        return vectorLength(x - coord - dx * t, y - path[i + 1] - dy * t) < 13;
      }),
  );

const ORNATE_LAMP_STREETS = new Set([
  'Невский проспект',
  'Большая Морская улица',
  'Малая Морская улица',
  'Сенатская площадь',
  'улица Рубинштейна',
  'Владимирский проспект',
]);

/** места у края: точка, нормаль, расстояние */
type EdgeSpots = number[][] & {
  /** расстояние до края изнутри */
  deep: number;
};

/** места у краёв мостовой вокруг точки внутри неё */
function findPavementEdgeSpots(tile: number, x: number, y: number) {
  const patches = workerCityState.squaresByTile.get(tile);
  if (!patches) {
    return null;
  }
  let rings: number[][] | null = null;
  for (let i = 0; i < patches.length; i++) {
    if (patches[i].isHole) {
      continue;
    }
    const polygon = [patches[i].outline];
    for (; patches[i + 1] && patches[i + 1].isHole;) {
      polygon.push(patches[++i].outline);
    }
    if (isPointInRings(polygon, x, y)) {
      rings = polygon;
      break;
    }
  }
  if (!rings) {
    return null;
  }
  const spots = [] as unknown as EdgeSpots;
  let deepest = 1000000000;
  const collect = (ring: ArrayLike<number>, isOutward?: number) => {
    const pointCount = ring.length;
    for (let i = 0; i < pointCount; i += 2) {
      const j = (i + 2) % pointCount;
      const ax = ring[i];
      const ay = ring[i + 1];
      const dx = ring[j] - ax;
      const dy = ring[j + 1] - ay;
      const lengthSq = dx * dx + dy * dy;
      if (lengthSq < 4) {
        continue;
      }
      const t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / lengthSq));
      const px = ax + dx * t;
      const py = ay + dy * t;
      const distance = vectorLength(x - px, y - py);
      if (!isOutward) {
        deepest = Math.min(deepest, distance);
      }
      if (distance < 16 && distance > 0.01) {
        const nx = (x - px) / distance;
        const ny = (y - py) / distance;
        spots.push([px + nx * (isOutward ? -0.5 : 0.45), py + ny * (isOutward ? -0.5 : 0.45), nx, ny, distance]);
      }
    }
  };
  for (const ring of rings) {
    collect(ring);
  }
  for (const green of workerCityState.workerCity.greensByTile.get(tile) || []) {
    if (!green.hole && green.kind != 4 && green.kind != 5 && green.kind != 6 && !isPointInRings([green.outline], x, y)) {
      collect(green.outline, 1);
    }
  }
  spots.sort((a, b) => a[4] - b[4]);
  spots.deep = deepest;
  return spots;
}

/** расставляет фонари вдоль дорог и по скверам плитки */
export function placeStreetLamps(tile: number) {
  const cached = lampSpotsByTile.get(tile);
  if (cached) {
    return cached;
  }
  const originX = CITY_MIN_X + (tile % TILE_COLUMNS) * TILE_SIZE;
  const originY = CITY_MIN_Y + ((tile / TILE_COLUMNS) | 0) * TILE_SIZE;
  const lamps: number[] = [];
  const nearRoad = indexSegments(roadSegmentsAt(tile));
  for (const road of workerCityState.roadsByTileWorkerCity.get(tile) || []) {
    if (road.roadClass > 4 || (road.roadClass == 0 && !road.z)) {
      continue;
    }
    const path = road.points;
    let nextAt = hash01(road.index, 3) * 20;
    let passed = 0;
    let side = 1;
    const isBothSides = road.w > 13 && !road.isOneWay;
    const isOrnate = ORNATE_LAMP_STREETS.has(workerCityState.workerCity.names[road.nameIndex - 1]);
    if (workerCityState.zayachyFlag && road.z && road.w >= 14 && workerCityState.workerCity.names[road.nameIndex - 1] == 'ЗСД') {
      let nextAt = 27;
      for (let i = 0; i < path.length - 2; i += 2) {
        const dx = path[i + 2] - path[i];
        const dy = path[i + 3] - path[i + 1];
        const segmentLength = vectorLength(dx, dy);
        if (!(segmentLength < 0.5)) {
          for (; nextAt < segmentLength; nextAt += 36) {
            const t = nextAt / segmentLength;
            const offset = road.w / 2 - 3.8;
            const x = path[i] + dx * t + (dy / segmentLength) * offset;
            const y = path[i + 1] + dy * t - (dx / segmentLength) * offset;
            if (x >= originX && x < originX + TILE_SIZE && y >= originY && y < originY + TILE_SIZE) {
              lamps.push(
                x - originX,
                road.z[i / 2] + (road.z[i / 2 + 1] - road.z[i / 2]) * t + 1.2,
                originY - y,
                Math.atan2(-dy / segmentLength, -dx / segmentLength) + Math.PI * 28,
                3,
              );
            }
          }
          nextAt -= segmentLength;
        }
      }
      continue;
    }
    for (let i = 0; i < path.length - 2; i += 2) {
      const dx = path[i + 2] - path[i];
      const dy = path[i + 3] - path[i + 1];
      const segmentLength = vectorLength(dx, dy);
      for (; nextAt < passed + segmentLength;) {
        const t = (nextAt - passed) / segmentLength;
        const z = road.z ? road.z[i / 2] + (road.z[i / 2 + 1] - road.z[i / 2]) * t : 0;
        const offset = road.w / 2 + (road.isBridge ? 1.7 : 0.9);
        for (let lampSide of isBothSides ? [1, -1] : [side]) {
          let x = path[i] + dx * t - (dy / segmentLength) * offset * lampSide;
          let y = path[i + 1] + dy * t + (dx / segmentLength) * offset * lampSide;
          if (
            !(x < originX - 18 || x > originX + TILE_SIZE + 18 || y < originY - 18 || y > originY + TILE_SIZE + 18) &&
            !(
              isNearPath(tile, x, y, 2.4) &&
              (isBothSides ||
                ((lampSide = -lampSide),
                (x = path[i] + dx * t - (dy / segmentLength) * offset * lampSide),
                (y = path[i + 1] + dy * t + (dx / segmentLength) * offset * lampSide),
                isNearPath(tile, x, y, 2.4)))
            )
          ) {
            for (
              let push = 0;
              push < 6 &&
              !road.z &&
              (nearRoad(x, y, 0.2) || nearRoad(x - (dy / segmentLength) * lampSide * 1.7, y + (dx / segmentLength) * lampSide * 1.7, 0));
              push++
            ) {
              x -= (dy / segmentLength) * 2.5 * lampSide;
              y += (dx / segmentLength) * 2.5 * lampSide;
            }
            if (
              x >= originX &&
              x < originX + TILE_SIZE &&
              y >= originY &&
              y < originY + TILE_SIZE &&
              (road.z ||
                (!nearRoad(x, y, 0.2) &&
                  !nearRoad(x - (dy / segmentLength) * lampSide * 1.7, y + (dx / segmentLength) * lampSide * 1.7, 0))) &&
              !isNearPath(tile, x, y, 2.2) &&
              (road.isBridge ||
                z > 0.6 ||
                (!isInPond(tile, x, y) && !buildingHits.hitsSquare(tile, x, y, 0.3) && !buildingHits.in(tile, x, y, 32))) &&
              !(
                road.isBridge &&
                probeCrossingRoads(
                  road,
                  road.nearbySegments ||
                    (road.nearbySegments = collectNearbySegments(tile, road, -1000000000, -1000000000, 1000000000, 1000000000)),
                  x,
                  y,
                  z,
                  (-dy / segmentLength) * lampSide,
                  (dx / segmentLength) * lampSide,
                  dx / segmentLength,
                  dy / segmentLength,
                ).some((hit, role) => hit && role != 1)
              ) &&
              !lamps.some(
                (lampX, coordIndex) =>
                  coordIndex % 5 == 0 &&
                  Math.abs(lampX - x + originX) < 11 &&
                  Math.abs(lamps[coordIndex + 2] + y - originY) < 11 &&
                  vectorLength(lampX - x + originX, lamps[coordIndex + 2] + y - originY) < 11,
              )
            ) {
              lamps.push(
                x - originX,
                z,
                -(y - originY),
                Math.atan2((-dx / segmentLength) * lampSide, (-dy / segmentLength) * lampSide) +
                  (road.w > 9.5 || (road.roadClass < 3 && road.w > 7) ? Math.round(Math.min(road.w, 40)) * Math.PI * 2 : 0),
                isOrnate ? 2 : vectorLength(x, y) < 5200 ? 0 : 1,
              );
            }
          }
        }
        side = -side;
        nextAt += isBothSides ? 34 : 27;
      }
      passed += segmentLength;
    }
  }
  {
    const patches = workerCityState.pathsByTile.get(tile) || [];
    const nearCurb = indexSegments(
      patches.flatMap((patch) =>
        patch.kind
          ? [...Array(patch.path.length / 2 - 1)].flatMap((unused, i) => [
              patch.path[i * 2],
              patch.path[i * 2 + 1],
              patch.path[i * 2 + 2],
              patch.path[i * 2 + 3],
              patch.kind == 1 ? 2.5 : 2,
              3,
            ])
          : [],
      ),
    );
    const nearAreaEdge = indexSegments(
      patches.flatMap((patch) =>
        patch.kind
          ? []
          : [...Array(patch.path.length / 2 - 1)].flatMap((unused, i) => [
              patch.path[i * 2],
              patch.path[i * 2 + 1],
              patch.path[i * 2 + 2],
              patch.path[i * 2 + 3],
              1,
              3,
            ]),
      ),
    );
    let added = 0;
    for (const patch of patches) {
      if (patch.kind || added > 50) {
        continue;
      }
      const path = patch.path;
      let nextAt = 8 + hash01(Math.round(path[0]), Math.round(path[1])) * 8;
      let passed = 0;
      let side = 1;
      for (let i = 0; i < path.length - 2; i += 2) {
        const dx = path[i + 2] - path[i];
        const dy = path[i + 3] - path[i + 1];
        const segmentLength = vectorLength(dx, dy);
        for (; nextAt < passed + segmentLength; nextAt += 30) {
          const t = (nextAt - passed) / segmentLength;
          const x = path[i] + dx * t - (dy / segmentLength) * 1.7 * side;
          const y = path[i + 1] + dy * t + (dx / segmentLength) * 1.7 * side;
          const localX = x - originX;
          const localZ = originY - y;
          if (x < originX + 1 || x >= originX + TILE_SIZE - 1 || y < originY + 1 || y >= originY + TILE_SIZE - 1 || added > 50) {
            continue;
          }
          const isFree = (x: number, y: number, gap: number) => {
            const localX = x - originX;
            const localZ = originY - y;
            if (localX < 1 || localX >= TILE_SIZE - 1 || -localZ < 1 || -localZ >= TILE_SIZE - 1) {
              return false;
            }
            for (let i = 0; i < lamps.length; i += 5) {
              if (vectorLength(lamps[i] - localX, lamps[i + 2] - localZ) <= gap) {
                return false;
              }
            }
            return (
              !nearRoad(x, y, 0.4) &&
              !nearCurb(x, y, 0.4) &&
              !nearAreaEdge(x, y, 0.25) &&
              !isInPond(tile, x, y) &&
              !buildingHits.hitsSquare(tile, x, y, 1)
            );
          };
          const edgeSpots = findPavementEdgeSpots(tile, path[i] + dx * t, path[i + 1] + dy * t) || findPavementEdgeSpots(tile, x, y);
          if (edgeSpots) {
            const spot = edgeSpots.find((spot) => isFree(spot[0], spot[1], 20));
            if (spot) {
              lamps.push(spot[0] - originX, 0, originY - spot[1], Math.atan2(spot[3], -spot[2]), vectorLength(x, y) < 5200 ? 0 : 1);
              added++;
              continue;
            }
            if (edgeSpots.deep < 45) {
              continue;
            }
          }
          if (!isFree(x, y, 22)) {
            const x2 = x + (dy / segmentLength) * 3.4 * side;
            const y2 = y - (dx / segmentLength) * 3.4 * side;
            if (edgeSpots || !isFree(x2, y2, 22)) {
              continue;
            }
            lamps.push(
              x2 - originX,
              0,
              originY - y2,
              Math.atan2((dx / segmentLength) * side, (dy / segmentLength) * side),
              vectorLength(x, y) < 5200 ? 0 : 1,
            );
            added++;
            continue;
          }
          lamps.push(
            localX,
            0,
            localZ,
            Math.atan2((-dx / segmentLength) * side, (-dy / segmentLength) * side),
            vectorLength(x, y) < 5200 ? 0 : 1,
          );
          added++;
          side = -side;
        }
        passed += segmentLength;
      }
    }
  }
  if (tileTouchesBridgeApproach(originX, originY, TILE_SIZE)) {
    for (let i = lamps.length - 5; i >= 0; i -= 5) {
      if (!lamps[i + 1] && isOnBridgeApproach(lamps[i] + originX, originY - lamps[i + 2], 0.4)) {
        lamps.splice(i, 5);
      }
    }
  }
  lampSpotsByTile.set(tile, lamps);
  if (lampSpotsByTile.size > 300) {
    lampSpotsByTile.delete(lampSpotsByTile.keys().next().value!);
  }
  return lamps;
}
