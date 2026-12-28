import { clamp } from '../../shared/math.js';
import { between, randomSide } from '../../shared/random.js';

export const hitChance = (level, distance, speed) => clamp(0.6 + level * 0.02 - distance * 0.013 - speed * 0.045, 0.05, 0.65);

export const shotPause = (level) => (1.35 - level * 0.07) * between(0.75, 1.35);

export const missPoint = ([x, y, z], yaw) => {
  const [side, up] = [between(0.45, 1.5) * randomSide(), between(-0.4, 0.7)];
  return [x + Math.cos(yaw) * side, y + up, z + Math.sin(yaw) * side];
};

export const loudnessAt = (distance) => Math.max(0.08, 1 / (1 + (distance / 14) ** 2));

export const directionTo = (from, to) => {
  const way = to.map((value, i) => value - from[i]);
  const length = Math.hypot(...way);
  return way.map((value) => value / length);
};
