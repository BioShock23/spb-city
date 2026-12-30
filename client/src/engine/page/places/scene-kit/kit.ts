import { vectorLength } from '../../../shared/math/vector-length.ts';
import { cross, dot } from '../../../shared/math/vec3.ts';
import type { Grip } from '../../people/pose-library.ts';

export const normalizeVector = (vector: number[]) => {
  const size = vectorLength(vector[0], vector[1], vector[2]) || 1;
  return [vector[0] / size, vector[1] / size, vector[2] / size];
};

export const rejectFromAxis = (vector: number[], axis: number[]) => {
  const projection = dot(vector, axis);
  return normalizeVector([vector[0] - axis[0] * projection, vector[1] - axis[1] * projection, vector[2] - axis[2] * projection]);
};

export const makeHandPose = (
  side: string,
  grip: number[],
  fingers = [0, 1, 0],
  palmNormal?: number[],
  elbow?: number[] | 0,
  extra?: Partial<Grip>,
): Grip => {
  const sign = side == 'R' ? 1 : -1;
  const fingerAxis = normalizeVector(fingers);
  palmNormal = rejectFromAxis(palmNormal || [sign * 0.85, 0, -0.5], fingerAxis);
  return {
    handPoint: grip,
    fingerDirection: sign > 0 ? cross(palmNormal, fingerAxis) : cross(fingerAxis, palmNormal),
    palmNormal,
    elbowDirection: elbow || [-sign * 0.6, -1, -0.3],
    ...extra,
  };
};
