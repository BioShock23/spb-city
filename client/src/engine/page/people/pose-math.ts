// @ts-nocheck
import { clamp } from '../../shared/math/scalar.ts';

export const smoothStepPose = (x, edge0, edge1) => {
  const t = clamp((x - edge0) / (edge1 - edge0 || 0.000001), 0, 1);
  return t * t * (3 - 2 * t);
};
