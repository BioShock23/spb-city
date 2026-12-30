import { mix } from '../../shared/math.ts';
import type { AddBar } from './mesh.ts';

export const SKIN = [0.62, 0.38, 0.27];
const SLEEVE = [0.05, 0.075, 0.12];

export const arm = (bar: AddBar, { hand, elbow }: { hand: number[]; elbow: number[] }) => {
  const delta = elbow.map((value: number, i: number) => value - hand[i]);
  const length = Math.hypot(...delta);
  const yaw = Math.atan2(delta[0], delta[2]);
  const pitch = -Math.asin(delta[1] / length);
  bar({ at: mix(hand, elbow, 0.2), size: [0.05, 0.055, length * 0.4], bevel: 0.3, pitch, yaw, color: SKIN });
  bar({ at: mix(hand, elbow, 0.68), size: [0.085, 0.09, length * 0.72], bevel: 0.3, pitch, yaw, color: SLEEVE });
};

export const supportHand = (bar: AddBar, [x, y, z]: number[], width: number) => {
  bar({ at: [x, y - 0.012, z], size: [width, 0.034, 0.085], bevel: 0.35, color: SKIN });
  for (let i = 0; i < 4; i++)
    bar({ at: [x + width * 0.52, y + 0.014, z - 0.031 + i * 0.021], size: [0.015, 0.05, 0.018], bevel: 0.35, color: SKIN });
  bar({ at: [x - width * 0.5, y + 0.016, z + 0.012], size: [0.017, 0.05, 0.022], bevel: 0.35, color: SKIN });
};
