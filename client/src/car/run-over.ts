// @ts-nocheck
import { clamp } from '../shared/math.ts';

const REACH = 2.1;

/** Ищет прохожих перед бампером тремя лучами и бросает найденных вперёд и вверх. */
export const runOver = (people, { x, y, height, vx, vy, speed }, { edge, slowest, softest }, dt: number, onHit?) => {
  if (!people || speed < slowest) return;
  const heading = [vx / speed, 0, -vy / speed];
  for (const offset of [-edge, 0, edge]) {
    const found = people.trace([x - heading[2] * offset, height, -y + heading[0] * offset], heading, REACH + speed * dt);
    if (!found || found.target.body) continue;
    people.hit(found.target, [heading[0], 0.25, heading[2]], clamp(speed / 5, softest, 4));
    onHit?.();
  }
};
