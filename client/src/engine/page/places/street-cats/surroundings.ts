import { vectorLength } from '../../../shared/math/vector-length.ts';
import { clamp } from '../../../shared/math/scalar.ts';
import { tileIndexAt } from '../../../shared/city/grid.ts';
import type { WorldContext } from '../../player/on-foot.ts';
import type { WallSegment } from '../../player/collision.ts';

/** расстояние от точки до ближайшей стены в эту сторону, не дальше maxDistance */
export const rayDistance = (walls: WallSegment[], x: number, y: number, angle: number, maxDistance: number) => {
  const sin = Math.sin(angle);
  const cos = Math.cos(angle);
  let nearest = maxDistance;
  for (const wall of walls) {
    const wallX = wall[2] - wall[0];
    const wallY = wall[3] - wall[1];
    const denominator = sin * wallY - cos * wallX;
    if (Math.abs(denominator) < 0.000001) {
      continue;
    }
    const offsetX = wall[0] - x;
    const offsetY = wall[1] - y;
    const distance = (offsetX * wallY - offsetY * wallX) / denominator;
    const along = (offsetX * cos - offsetY * sin) / denominator;
    if (distance > 0.05 && distance < nearest && along >= 0 && along <= 1) {
      nearest = distance;
    }
  }
  return nearest;
};

interface SurroundingsOptions extends Pick<WorldContext, 'roadsNear' | 'tiles'> {
  wallsAt: WorldContext['segs'];
  isLoaded: WorldContext['segsUp'];
  isInBuilding: WorldContext['isInsideBuilding'];
  isInSolid: (x: number, y: number) => unknown;
  groundHeight: WorldContext['ground'];
}

export type Surroundings = ReturnType<typeof createSurroundings>;

/** что вокруг места: стены, дороги, деревья, свободна ли дорога */
export function createSurroundings({ wallsAt, isLoaded, isInBuilding, isInSolid, groundHeight, roadsNear, tiles }: SurroundingsOptions) {
  const isAreaLoaded = (x: number, y: number, radius: number) => {
    for (let j = -1; j < 2; j++) {
      for (let i = -1; i < 2; i++) {
        if (!isLoaded(tileIndexAt(x + i * radius, y + j * radius))) {
          return false;
        }
      }
    }
    return true;
  };
  const wallsAround = (x: number, y: number, radius: number) => {
    const walls: WallSegment[] = [];
    const seenCells = new Set();
    for (let j = -1; j < 2; j++) {
      for (let i = -1; i < 2; i++) {
        const key = tileIndexAt(x + i * radius, y + j * radius);
        if (!seenCells.has(key)) {
          seenCells.add(key);
          for (const wall of wallsAt(key)) {
            if (
              Math.min(wall[0], wall[2]) < x + radius &&
              Math.max(wall[0], wall[2]) > x - radius &&
              Math.min(wall[1], wall[3]) < y + radius &&
              Math.max(wall[1], wall[3]) > y - radius
            ) {
              walls.push(wall);
            }
          }
        }
      }
    }
    return walls;
  };
  const roadClearance = (x: number, y: number) => {
    let best = 99;
    for (const road of roadsNear(x, y, 0)) {
      if (road.roadClass > 3) {
        continue;
      }
      const points = road.points;
      for (let i = 0; i < points.length - 2; i += 2) {
        const dx = points[i + 2] - points[i];
        const dy = points[i + 3] - points[i + 1];
        const t = clamp(((x - points[i]) * dx + (y - points[i + 1]) * dy) / (dx * dx + dy * dy + 1e-9), 0, 1);
        best = Math.min(best, vectorLength(points[i] + dx * t - x, points[i + 1] + dy * t - y) - road.w / 2);
      }
    }
    return best;
  };
  const isFreeSpot = (x: number, y: number, radius = 0.35) => {
    const ground = groundHeight(x, y, 0.2);
    if (ground === null || ground > 0.4 || isInBuilding(x, y) || isInSolid(x, y)) {
      return false;
    }
    const tile = tiles.get(tileIndexAt(x, y));
    if (tile && tile.trees) {
      for (let i = 0; i < tile.trees.length; i += 4) {
        const dx = tile.originX + tile.trees[i] - x;
        const dy = tile.originY - tile.trees[i + 1] - y;
        if (dx * dx + dy * dy < (radius + 0.2) ** 2) {
          return false;
        }
      }
    }
    return true;
  };
  const isPathClear = (fromX: number, fromY: number, toX: number, toY: number) => {
    const pathLength = vectorLength(toX - fromX, toY - fromY);
    const steps = Math.ceil(pathLength / 0.6);
    for (let i = 1; i <= steps; i++) {
      if (!isFreeSpot(fromX + ((toX - fromX) * i) / steps, fromY + ((toY - fromY) * i) / steps)) {
        return false;
      }
    }
    return true;
  };
  return { isAreaLoaded, wallsAround, roadClearance, isFreeSpot, isPathClear };
}
