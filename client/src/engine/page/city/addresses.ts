import { vectorLength } from '../../shared/math/vector-length.ts';
import type { City } from '../../shared/city/decode.ts';
import type { Road } from '../../shared/city/decode/roads-and-water.ts';
import type { Vec2 } from '../../shared/math/vec3.ts';

const addressSpotOverrides: Record<string, number[]> = {
  'улица Типанова|22': [1407, -9714, 1407.45, -9718.3, -0.17],
  'проспект Маршала Блюхера|57 к3': [6096.6, 3713.6, 6096.6, 3723.3, 0.06],
};

/** выбор дома по номеру и точка перед фасадом */
interface AddressLocatorParts {
  city: City;
  roadsNear: (x: number, y: number, tileRadius: number) => Iterable<Road>;
  isInBuilding: (x: number, y: number) => boolean;
  inSol: (x: number, y: number) => boolean;
  ground: (x: number, y: number, maxHeight: number) => number | null;
  water: (x: number, y: number) => boolean;
}

/** Откуда смотреть на дом и куда. */
export interface AddressSpot {
  x: number;
  y: number;
  facadeX: number;
  facadeY: number;
  distance: number;
  pitch?: number;
}

/** дом, его номер как написан и номер без пробелов */
export type HouseMatch = [building: number, label: string, normalized: string];

export function createAddressLocator({ city, roadsNear, isInBuilding, inSol: isInSolid, ground: groundHeight, water: isWater }: AddressLocatorParts) {
  const buildings = city.buildings;
  const footprintInfo = (building: number) => {
    const first = buildings.ring[buildings.firstRing[building]];
    const end = buildings.ring[buildings.firstRing[building] + 1];
    let cx = 0;
    let cy = 0;
    let doubleArea = 0;
    for (let i = first; i < end; i++) {
      const j = i + 1 < end ? i + 1 : first;
      cx += buildings.pointX[i] / (end - first);
      cy += buildings.pointY[i] / (end - first);
      doubleArea += buildings.pointX[i] * buildings.pointY[j] - buildings.pointX[j] * buildings.pointY[i];
    }
    return {
      a: first,
      z: end,
      x: cx,
      y: cy,
      area: Math.abs(doubleArea) / 2,
    };
  };
  const closestOnSegment = (segment: number[], x: number, y: number) => {
    const dx = segment[2] - segment[0];
    const dy = segment[3] - segment[1];
    const t = Math.max(0, Math.min(1, ((x - segment[0]) * dx + (y - segment[1]) * dy) / (dx * dx + dy * dy + 1e-9)));
    return [segment[0] + dx * t, segment[1] + dy * t];
  };
  const roadSegmentsNear = (x: number, y: number, accepts: (road: Road) => boolean) => {
    const segments: number[][] = [];
    for (const road of roadsNear(x, y, 1)) {
      if (accepts(road)) {
        for (let i = 0, points = road.points; i < points.length - 2; i += 2) {
          segments.push([points[i], points[i + 1], points[i + 2], points[i + 3], road.w / 2]);
        }
      }
    }
    return segments;
  };
  const isSightClear = (x: number, y: number, x2: number, y2: number) => {
    const distance = vectorLength(x2 - x, y2 - y);
    for (let s = 0; s < distance; s += 1.5) {
      if (isInBuilding(x + ((x2 - x) * s) / distance, y + ((y2 - y) * s) / distance)) {
        return false;
      }
    }
    return true;
  };
  const facadeWalls = (building: number, segments: number[][]) => {
    const { a: first, z: end } = footprintInfo(building);
    const walls = [];
    if (segments.length) {
      for (let i = first; i < end; i++) {
        const j = i + 1 < end ? i + 1 : first;
        const dx = buildings.pointX[j] - buildings.pointX[i];
        const dy = buildings.pointY[j] - buildings.pointY[i];
        const wallLength = vectorLength(dx, dy);
        if (wallLength < 3) {
          continue;
        }
        const x = (buildings.pointX[i] + buildings.pointX[j]) / 2;
        const y = (buildings.pointY[i] + buildings.pointY[j]) / 2;
        let normal = [dy / wallLength, -dx / wallLength];
        let bestGap = 1000000000;
        let bestPoint: number[] | undefined;
        if (isInBuilding(x + normal[0] * 0.6, y + normal[1] * 0.6)) {
          normal = [-normal[0], -normal[1]];
        }
        for (const segment of segments) {
          const foot = closestOnSegment(segment, x, y);
          const gap = vectorLength(foot[0] - x, foot[1] - y) - segment[4];
          if (gap < bestGap) {
            bestGap = gap;
            bestPoint = foot;
          }
        }
        const reach = vectorLength(bestPoint![0] - x, bestPoint![1] - y) || 1;
        if (
          bestGap < 60 &&
          ((bestPoint![0] - x) * normal[0] + (bestPoint![1] - y) * normal[1]) / reach > 0.75 &&
          isSightClear(x + normal[0] * 0.8, y + normal[1] * 0.8, x + normal[0] * Math.max(1, bestGap), y + normal[1] * Math.max(1, bestGap))
        ) {
          walls.push([wallLength, x, y, normal[0], normal[1], bestGap]);
        }
      }
    }
    return walls;
  };
  const ownStreetSegments = (building: number) => {
    const streetName = city.names[buildings.street[building] - 1];
    const footprint = footprintInfo(building);
    return roadSegmentsNear(footprint.x, footprint.y, (road: Road) => city.names[road.nameIndex - 1] == streetName);
  };
  const prominence = (building: number) => {
    const frontage = facadeWalls(building, ownStreetSegments(building)).reduce((sum, wall) => sum + wall[0] * (wall[5] < 30 ? 1 : 0.5), 0);
    const area = footprintInfo(building).area;
    return (
      area *
      Math.min(8, 2 + buildings.heightQuarters[building] / 20) *
      (frontage > 6 ? Math.min(6, 1 + frontage / 12) : 0.25) *
      (frontage > 6 && area > 80 && buildings.heightQuarters[building] > 20 ? 1000 : 1)
    );
  };
  return {
    pick: (matches: HouseMatch[], query: string) => {
      const rankNumber = (houseNumber: string) =>
        houseNumber == query || houseNumber.startsWith(query + '/') || houseNumber.startsWith(query + '-')
          ? 0
          : /^\d/.test(houseNumber.slice(query.length))
            ? 2
            : 1;
      const candidates = matches.map(([building, label, normalized]) => ({
        b: building,
        houseNumber: label,
        matchRank: rankNumber(normalized),
        w: 0,
      }));
      for (const candidate of candidates) {
        if (candidate.matchRank < 2) {
          candidate.w = prominence(candidate.b) * (/к\d/.test(candidate.houseNumber.replace(/\s/g, '')) ? 0.5 : 1);
        }
      }
      candidates.sort((a, b) => a.matchRank - b.matchRank || (a.matchRank < 2 ? b.w - a.w : a.houseNumber.length - b.houseNumber.length));
      if (candidates[0] && candidates[0].matchRank == 1 && /^\d+$/.test(query)) {
        candidates[0].houseNumber = query;
      }
      const seen = new Set();
      return candidates.filter((candidate) => !seen.has(candidate.houseNumber) && seen.add(candidate.houseNumber)).slice(0, 3);
    },
    spot: (building: number): AddressSpot | null => {
      const override =
        addressSpotOverrides[city.names[buildings.street[building] - 1] + '|' + city.nums[buildings.houseNumberIndex[building]]];
      if (override) {
        return {
          x: override[0],
          y: override[1],
          facadeX: override[2],
          facadeY: override[3],
          pitch: override[4],
          distance: 9,
        };
      }
      const footprint = footprintInfo(building);
      const streetsAround = roadSegmentsNear(footprint.x, footprint.y, (road: Road) => road.roadClass > 0 && road.roadClass < 5);
      for (const segments of [ownStreetSegments(building), streetsAround]) {
        const walls = facadeWalls(building, segments);
        if (!walls.length) {
          continue;
        }
        let weightSum = 0;
        let x = 0;
        let y = 0;
        for (const wall of walls) {
          const weight = wall[0] / (1 + wall[5] / 20);
          weightSum += weight;
          x += wall[1] * weight;
          y += wall[2] * weight;
        }
        x /= weightSum;
        y /= weightSum;
        walls.sort((a, b) => vectorLength(a[1] - x, a[2] - y) - a[0] * 0.4 - vectorLength(b[1] - x, b[2] - y) + b[0] * 0.4);
        const isStandable = (x: number, y: number) => {
          for (const [dx, dy] of [
            [0, 0],
            [1, 0],
            [-1, 0],
            [0, 1],
            [0, -1],
          ]) {
            if (isInBuilding(x + dx, y + dy) || isInSolid(x + dx, y + dy) || isWater(x + dx * 2, y + dy * 2)) {
              return false;
            }
          }
          for (const segment of streetsAround) {
            const foot = closestOnSegment(segment, x, y);
            if (vectorLength(foot[0] - x, foot[1] - y) < segment[4] + 0.5) {
              return false;
            }
          }
          return groundHeight(x, y, 30) !== null;
        };
        let fallback: AddressSpot | null = null;
        for (const wall of walls.slice(0, 6)) {
          const pointAtDistance = (distance: number): Vec2 => [wall[1] + wall[3] * distance, wall[2] + wall[4] * distance];
          let nearDistance = 0;
          let farDistance = 0;
          for (let s = Math.max(2, Math.min(wall[5], 26) - 0.6); s >= 2 && !nearDistance; s -= 0.6) {
            if (isStandable(...pointAtDistance(s))) {
              nearDistance = s;
            }
          }
          if (nearDistance < 11) {
            for (let s = Math.max(11, wall[5] + 4); s < 46 && !farDistance; s += 0.35) {
              const point = pointAtDistance(s);
              if (isInBuilding(...point)) {
                break;
              }
              if (isStandable(...point)) {
                farDistance = s;
              }
            }
          }
          const chosenDistance = farDistance || nearDistance;
          if (chosenDistance) {
            const point = pointAtDistance(chosenDistance);
            const viewSpot = {
              x: point[0],
              y: point[1],
              facadeX: wall[1],
              facadeY: wall[2],
              distance: chosenDistance,
            };
            if (chosenDistance >= 7) {
              return viewSpot;
            }
            fallback ||= viewSpot;
          }
        }
        if (fallback) {
          return fallback;
        }
      }
      return null;
    },
    box: footprintInfo,
  };
}
