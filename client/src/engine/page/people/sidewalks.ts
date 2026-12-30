import { vectorLength } from '../../shared/math/vector-length.ts';
import { detailTiles } from '../tiles/tile-streaming.ts';
import { visibilityStateVisibility } from '../tiles/visibility.ts';
import { isInsideBuilding } from '../player/collision.ts';
import { isWaterAt, roadDeckHeightAt } from '../city/ground-height.ts';
import { clamp, lerp } from '../../shared/math/scalar.ts';
import type { Road } from '../../shared/city/decode/roads-and-water.ts';
import type { Walker } from './walkers/kit.ts';

export let sidewalkOffsetForDebug: typeof sidewalkOffset;

let yardRoadsVersion = -1;

let yardRoads: Road[] = [];

export const collectYardRoads = () => {
  if (yardRoadsVersion !== visibilityStateVisibility.sceneVersion) {
    yardRoadsVersion = visibilityStateVisibility.sceneVersion;
    yardRoads = [];
    for (const tile of detailTiles.values()) {
      yardRoads.push(...((tile.yardPaths || []) as Road[]));
    }
  }
  return yardRoads;
};

export const yardRoadsAt = (x: number, y: number, exceptRoad: Road) => {
  const found: [road: Road, pointIndex: number][] = [];
  for (const road of yardRoads) {
    if (road === exceptRoad) {
      continue;
    }
    const points = road.points;
    for (let i = 0; i < points.length; i += 2) {
      if (Math.abs(points[i] - x) < 1.2 && Math.abs(points[i + 1] - y) < 1.2) {
        found.push([road, i / 2]);
        break;
      }
    }
  }
  return found;
};

/** сколько места для пешехода сбоку дороги */
export const sidewalkOffset = (road: Road, segmentIndex: number, distance: number, side: number) => {
  if (road.in) {
    return side > 0 ? 0 : road.isBridge || road.z![segmentIndex] > 0.3 ? 2.6 : 9;
  }
  if (road.isBridge) {
    return 9;
  }
  const points = road.points;
  const startX = points[segmentIndex * 2];
  const startY = points[segmentIndex * 2 + 1];
  const segmentLength = vectorLength(points[segmentIndex * 2 + 2] - startX, points[segmentIndex * 2 + 3] - startY) || 0.01;
  const cacheKey = ((segmentIndex * 2 + (side > 0 ? 1 : 0)) << 10) + ((clamp(distance, 0, segmentLength) / 4) | 0);
  let offset = (road.sidewalkOffsets ??= new Map()).get(cacheKey);
  if (offset !== undefined) {
    return offset;
  }
  const directionX = (points[segmentIndex * 2 + 2] - startX) / segmentLength;
  const directionY = (points[segmentIndex * 2 + 3] - startY) / segmentLength;
  const sampleStart = Math.floor(clamp(distance, 0, segmentLength) / 4) * 4;
  offset = 0;
  for (const candidate of [3.1, 2.3, 1.5, 0.9, 0.5]) {
    if (
      [-1.5, 2, 5.5].every((sampleOffset) => {
        const along = clamp(sampleStart + sampleOffset, 0, segmentLength);
        const across = (road.w / 2 + candidate + 0.8) * side;
        const x = startX + directionX * along - directionY * across;
        const y = startY + directionY * along + directionX * across;
        return !isWaterAt(x, y) || roadDeckHeightAt(x, y, 2) > -5;
      })
    ) {
      offset = candidate;
      break;
    }
  }
  road.sidewalkOffsets.set(cacheKey, offset);
  return offset;
};

export function startSidewalks() {
  sidewalkOffsetForDebug = sidewalkOffset;
}

type SidewalkUser = Pick<Walker, 'wallInset' | 'lateralOffset'>;

/** точка тротуара: место, длина отрезка и направление */
export const sidewalkPoint = (walker: SidewalkUser, road: Road, segmentIndex: number, distance: number, side: number, target: number[] = []) => {
  const points = road.points;
  const startX = points[segmentIndex * 2];
  const startY = points[segmentIndex * 2 + 1];
  const endX = points[segmentIndex * 2 + 2];
  const endY = points[segmentIndex * 2 + 3];
  const segmentLength = vectorLength(endX - startX, endY - startY) || 0.01;
  const wallInset = walker.wallInset || 0;
  const offset =
    (road.roadClass == 4
      ? Math.max(wallInset ? 0 : 0.35, road.w / 2 - 0.5 + walker.lateralOffset * 0.2 - wallInset)
      : road.w / 2 +
        (road.isBridge
          ? 0.9
          : Math.max(
              0.3,
              Math.min(1.5 + walker.lateralOffset, road.maxSidewalkOffset || 9, sidewalkOffset(road, segmentIndex, distance, side) || 0.3) -
                wallInset,
            ))) * side;
  target[0] = lerp(startX, endX, distance / segmentLength) - ((endY - startY) / segmentLength) * offset;
  target[1] = lerp(startY, endY, distance / segmentLength) + ((endX - startX) / segmentLength) * offset;
  target[2] = segmentLength;
  target[3] = (endX - startX) / segmentLength;
  target[4] = (endY - startY) / segmentLength;
  return target;
};

const wallCheckPoint = [0, 0, 0, 0, 0];

/** прижимает пешехода к дороге, если впереди стена */
export const keepOffWalls = (walker: Walker) => {
  const hitsWall = (inset: number) => {
    walker.wallInset = inset;
    sidewalkPoint(walker, walker.r, walker.segmentIndex, walker.segmentDistance, walker.side, wallCheckPoint);
    const directionX = wallCheckPoint[3];
    const directionY = wallCheckPoint[4];
    const forward = walker.dir * 1.3;
    const sideways = 0.4 * walker.side;
    const x = wallCheckPoint[0] + directionX * forward - directionY * sideways;
    const y = wallCheckPoint[1] + directionY * forward + directionX * sideways;
    return isInsideBuilding(x, y);
  };
  let inset = walker.wallInset || 0;
  let attempts = 0;
  if (hitsWall(inset)) {
    for (; ++attempts < 9 && hitsWall((inset += 0.35));) {}
    if (attempts == 9) {
      inset = 0;
    }
  } else if (inset > 0 && !hitsWall(Math.max(0, inset - 0.35))) {
    inset = Math.max(0, inset - 0.35);
  }
  walker.wallInset = inset;
};
