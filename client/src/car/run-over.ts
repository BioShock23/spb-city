import { clamp } from '../shared/math.ts';
import type { People } from '../people/index.ts';

interface Moving {
  x: number;
  y: number;
  height: number;
  vx: number;
  vy: number;
  speed: number;
}

/** бампер: полуширина, скорость, с которой он сбивает, и самый слабый удар */
interface Bumper {
  edge: number;
  slowest: number;
  softest: number;
}

const REACH = 2.1;

/** Ищет прохожих перед бампером тремя лучами и бросает найденных вперёд и вверх. */
export const runOver = (people: Pick<People, 'trace' | 'hit'> | null | undefined, { x, y, height, vx, vy, speed }: Moving, { edge, slowest, softest }: Bumper, dt: number, onHit?: () => void) => {
  if (!people || speed < slowest) return;
  const heading = [vx / speed, 0, -vy / speed];
  for (const offset of [-edge, 0, edge]) {
    const found = people.trace([x - heading[2] * offset, height, -y + heading[0] * offset], heading, REACH + speed * dt);
    if (!found || found.target.body) continue;
    people.hit(found.target, [heading[0], 0.25, heading[2]], clamp(speed / 5, softest, 4));
    onHit?.();
  }
};
