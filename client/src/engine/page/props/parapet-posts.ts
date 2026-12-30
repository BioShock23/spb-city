import { vectorLength } from '../../shared/math/vector-length.ts';
import type { PropShape } from '../../shared/geometry/prop-shape.ts';

export const buildParapetPost = (mesh: PropShape) => {
  const granite = [0.225, 0.18, 0.16, 0];
  mesh.box(0, 0.34, 0, 0.48, 0.14, 0.56, granite);
  mesh.box(0, 0.48, 0, 0.35, 0.68, 0.42, granite);
  mesh.box(0, 1.16, 0, 0.45, 0.09, 0.52, granite);
  mesh.box(0, 1.25, 0, 0.3, 0.07, 0.36, granite);
};

export const buildParapetPostFar = (mesh: PropShape) => mesh.box(0, 0.35, 0, 0.36, 0.88, 0.42, [0.225, 0.18, 0.16, 0]);

/** расставляет тумбы по парапетам через 2,4 метра */
export const placeParapetPosts = (tile: { originX: number; originY: number }, walls: ArrayLike<number>) => {
  const positions: number[] = [];
  const scales: number[] = [];
  for (let i = 0; i < walls.length; i += 8) {
    if (Math.abs(walls[i + 5] - 1.2) > 0.01) {
      continue;
    }
    const startX = walls[i];
    const startY = walls[i + 1];
    const dx = walls[i + 2] - startX;
    const dy = walls[i + 3] - startY;
    const lengthM = vectorLength(dx, dy);
    const halfWidth = walls[i + 4] / 2;
    const angle = Math.atan2(dy, dx);
    for (let along = 0; along <= lengthM; along += 2.4) {
      positions.push(
        startX + (dx * along) / lengthM - walls[i + 6] * halfWidth - tile.originX,
        0,
        -(startY + (dy * along) / lengthM - walls[i + 7] * halfWidth - tile.originY),
        angle,
      );
      scales.push(1, 1, 1, 0);
    }
  }
  return [new Float32Array(positions), new Float32Array(scales)];
};
