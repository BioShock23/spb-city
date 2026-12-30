import { roadNet } from '../../../shared/driving/roads.ts';
import { vectorLength } from '../../../shared/math/vector-length.ts';
import { clamp } from '../../../shared/math/scalar.ts';
import type { Road } from '../../../shared/city/decode/roads-and-water.ts';
import type { CarGame } from '../car-drive.ts';
import type { BodyFit } from './body-fit.ts';

const MAX_ROAD_DISTANCE = 260;
const CURB_GAP = 1.2;

type RoadCandidate = [score: number, road: Road, pointIndex: number, t: number, length: number, ux: number, uy: number];

/** отрезки проезжих дорог рядом, лучшие первыми: [оценка, дорога, точка, доля, длина, направление x, y] */
function rankRoadSegments(roads: Iterable<Road>, x: number, y: number, groundHeight: number) {
  const candidates: RoadCandidate[] = [];
  for (const road of roads) {
    if (road.roadClass > 3 || road.w < 4) {
      continue;
    }
    const points = road.points;
    for (let i = 0; i < points.length - 2; i += 2) {
      const dx = points[i + 2] - points[i];
      const dy = points[i + 3] - points[i + 1];
      const segmentLength = vectorLength(dx, dy) || 1;
      const t = clamp(((x - points[i]) * dx + (y - points[i + 1]) * dy) / (segmentLength * segmentLength), 0, 1);
      const roadHeight = road.z ? road.z[i / 2] + (road.z[i / 2 + 1] - road.z[i / 2]) * t : 0;
      const distance = vectorLength(points[i] + dx * t - x, points[i + 1] + dy * t - y);
      if (!(distance > MAX_ROAD_DISTANCE)) {
        candidates.push([
          distance +
            (road.roadClass == 3 ? 8 : 0) +
            (segmentLength < 9 ? 6 : 0) +
            Math.max(0, Math.abs(roadHeight + 0.15 - groundHeight) - 0.6) * (groundHeight < 30 ? 14 : 0),
          road,
          i,
          t,
          segmentLength,
          dx / segmentLength,
          dy / segmentLength,
        ]);
      }
    }
  }

  return candidates.sort((a, b) => a[0] - b[0]);
}

const laneMiddle = (road: Road) => (road.isOneWay ? (road.w > 9 ? road.w / 4 : 0) : Math.min(road.w / 4, 3.2));
const curbside = (road: Road) => road.w / 2 - CURB_GAP;

/** ищет на своей стороне дороги место, куда машина встаёт целиком: [x, y, курс, земля] или null */
export function createSpawnSpotFinder({ game, canPlaceCar }: { game: CarGame; canPlaceCar: BodyFit['canPlaceCar'] }) {
  return (x: number, y: number, heading: number, groundHeight: number, { minDistance = 0, isAtCurb = false } = {}) => {
    const sinHeading = Math.sin(heading);
    const cosHeading = Math.cos(heading);
    const candidates = rankRoadSegments(game.roadsNear(x, y, 1), x, y, groundHeight);
    for (let candidateIndex = 0; candidateIndex < Math.min(candidates.length, 40); candidateIndex++) {
      const [, road, pointIndex, nearestT, segmentLength, ux, uy] = candidates[candidateIndex];
      const travelDirection = (road.rules?.direction || road.isOneWay || (ux * sinHeading + uy * cosHeading >= 0 ? 1 : -1)) as number;
      const arc = { r: road, direction: travelDirection, laneCount: (travelDirection > 0 ? road.rules?.forward : road.rules?.backward)! };
      const laneOffset = isAtCurb ? curbside(road)
        : arc.laneCount ? -travelDirection * roadNet.offset(road, travelDirection, roadNet.lane(arc, 0, false))
        : laneMiddle(road);
      const points = road.points;
      for (const shift of [0, 5, -5, 11, -11, 18, -18]) {
        const along = nearestT * segmentLength + shift * travelDirection;
        if (along < 1 || along > segmentLength - 1) {
          continue;
        }
        const spotX = points[pointIndex] + ux * along + uy * laneOffset * travelDirection;
        const spotY = points[pointIndex + 1] + uy * along - ux * laneOffset * travelDirection;
        const spotHeight = road.z
          ? road.z[pointIndex / 2] + ((road.z[pointIndex / 2 + 1] - road.z[pointIndex / 2]) * along) / segmentLength
          : 0;
        const spotHeading = Math.atan2(ux * travelDirection, uy * travelDirection);
        if (minDistance && vectorLength(spotX - x, spotY - y) < minDistance) {
          continue;
        }
        const ground = game.ground(spotX, spotY, spotHeight + 0.5);
        if (!(ground === null || Math.abs(ground - spotHeight - 0.15) > 0.8 || !canPlaceCar(spotX, spotY, spotHeading, ground))) {
          return [spotX, spotY, spotHeading, ground];
        }
      }
    }
    return null;
  };
}
