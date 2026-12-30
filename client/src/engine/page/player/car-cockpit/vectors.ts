import { vectorLength } from '../../../shared/math/vector-length.ts';
import { cos, sin } from '../car-interior.ts';
import type { Flag } from '../../../shared/math/scalar.ts';

export const normalize = (vector: number[]) => {
  const magnitude = vectorLength(vector[0], vector[1], vector[2]) || 1;
  return [vector[0] / magnitude, vector[1] / magnitude, vector[2] / magnitude];
};

export const cross = (a: number[], b: number[]) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

export const subtract = (a: number[], b: number[]) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];

export const addScaled = (base: number[], offset: number[], scale = 1) => [
  base[0] + offset[0] * scale,
  base[1] + offset[1] * scale,
  base[2] + offset[2] * scale,
];

/** поворот на крен, наклон и разворот, затем сдвиг в origin; направления не сдвигаются */
export const makeTransform =
  (origin: number[], pitchAngle = 0, yawAngle = 0, rollAngle = 0) =>
  (point: number[], isDirection?: Flag): number[] => {
    let [x, y, z] = point;
    let rotated;
    rotated = x * cos(rollAngle) - y * sin(rollAngle);
    y = x * sin(rollAngle) + y * cos(rollAngle);
    x = rotated;
    rotated = y * cos(pitchAngle) - z * sin(pitchAngle);
    z = y * sin(pitchAngle) + z * cos(pitchAngle);
    y = rotated;
    rotated = x * cos(yawAngle) + z * sin(yawAngle);
    z = -x * sin(yawAngle) + z * cos(yawAngle);
    x = rotated;
    return isDirection ? [x, y, z] : [x + origin[0], y + origin[1], z + origin[2]];
  };
