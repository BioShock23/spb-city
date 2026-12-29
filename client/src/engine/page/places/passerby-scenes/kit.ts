// @ts-nocheck
import { DEGREE } from '../scene-kit.ts';

export const headingDegrees = (dx: number, dz: number) => Math.atan2(dx, dz) / DEGREE;

export const lerpAngle = (fromAngle: number, toAngle: number, t: number) => {
  let delta = (toAngle - fromAngle) % 360;
  if (delta > 180) {
    delta -= 360;
  }
  if (delta < -180) {
    delta += 360;
  }
  return fromAngle + delta * t;
};
