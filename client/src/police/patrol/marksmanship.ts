// @ts-nocheck
import { clamp } from '../../shared/math.ts';
import { between, randomSide } from '../../shared/random.ts';

/** Рана от одной полицейской пули. */
export const WOUND = 8;
export const CAUSE = 'Застрелила полиция';

export const hitChance = (level: number, distance: number, speed: number) => clamp(0.6 + level * 0.02 - distance * 0.013 - speed * 0.045, 0.05, 0.65);

export const shotPause = (level: number) => (1.35 - level * 0.07) * between(0.75, 1.35);

export const missPoint = ([x, y, z], yaw: number) => {
  const [side, up] = [between(0.45, 1.5) * randomSide(), between(-0.4, 0.7)];
  return [x + Math.cos(yaw) * side, y + up, z + Math.sin(yaw) * side];
};
