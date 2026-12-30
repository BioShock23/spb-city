import { tileIndexAt } from '../../../shared/city/grid.ts';
import { vectorLength } from '../../../shared/math/vector-length.ts';
import { lerp } from '../../../shared/math/scalar.ts';

/** плитки вдоль дороги с запасом 20 м в стороны */
export function tilesAlongRoad(points: ArrayLike<number>) {
  const tileIndexes = new Set<number>();
  for (let i = 0; i < points.length - 2; i += 2) {
    const stepCount = Math.ceil(vectorLength(points[i + 2] - points[i], points[i + 3] - points[i + 1]) / 100) || 1;
    for (let stepIndex = 0; stepIndex <= stepCount; stepIndex++) {
      const x = lerp(points[i], points[i + 2], stepIndex / stepCount);
      const y = lerp(points[i + 1], points[i + 3], stepIndex / stepCount);
      for (const [offsetX, offsetY] of [
        [0, 0],
        [20, 0],
        [-20, 0],
        [0, 20],
        [0, -20],
      ]) {
        tileIndexes.add(tileIndexAt(x + offsetX, y + offsetY));
      }
    }
  }
  return tileIndexes;
}
