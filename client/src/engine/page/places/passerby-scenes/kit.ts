// @ts-nocheck
import { DEGREE } from '../scene-kit.ts';

export const headingDegrees = (dx, dz) => Math.atan2(dx, dz) / DEGREE;

export const lerpAngle = (fromAngle, toAngle, t) => {
  let delta = (toAngle - fromAngle) % 360;
  if (delta > 180) {
    delta -= 360;
  }
  if (delta < -180) {
    delta += 360;
  }
  return fromAngle + delta * t;
};
