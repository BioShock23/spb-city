import { CELL, columnAndRow, inside, SIDE, STEPS, WIDTH } from './grid.ts';
import type { LastSeen } from '../wanted.ts';
import type { Footing } from './footing.ts';

const BUDGET = 1.5;
const STRAIGHT = 4;
const DIAGONAL = 1.414;

export type Flood = ReturnType<typeof beginFlood>;

type IsOpen = Footing['isOpen'];

/** Волна расстояний от цели: far хранит длину пути до каждой клетки в клетках. */
export const beginFlood = ({ x, y, height }: LastSeen) => {
  const far = new Float32Array(WIDTH * WIDTH).fill(Infinity);
  const middle = SIDE * WIDTH + SIDE;
  far[middle] = 0;
  return { x, y, height, left: Math.floor(x / CELL) - SIDE, low: Math.floor(y / CELL) - SIDE, far, queue: [middle], next: 0 };
};

const freeSteps = ({ left, low, height }: Flood, cell: number, isOpen: IsOpen) => {
  const [column, row] = columnAndRow(cell);
  const free = STEPS.map(([dx, dy]) => inside(column + dx, row + dy) && isOpen(left + column + dx, low + row + dy, height));
  return free.map((open, i) => {
    const [dx, dy] = STEPS[i];
    return open && (i < STRAIGHT || (free[dx > 0 ? 0 : 1] && free[dy > 0 ? 2 : 3]));
  });
};

const visit = (flood: Flood, cell: number, isOpen: IsOpen) => {
  const { far, queue } = flood;
  const free = freeSteps(flood, cell, isOpen);
  STEPS.forEach(([dx, dy], i) => {
    if (!free[i]) return;
    const target = cell + dx + dy * WIDTH;
    const length = far[cell] + (i < STRAIGHT ? 1 : DIAGONAL);
    if (length >= far[target] - 0.01) return;
    if (far[target] === Infinity || length < far[target] - 1) queue.push(target);
    far[target] = length;
  });
};

/** Продолжает волну, пока не выйдет время кадра. Возвращает true, когда волна дошла до краёв. */
export const spreadFlood = (flood: Flood, isOpen: IsOpen) => {
  const until = performance.now() + BUDGET;
  while (flood.next < flood.queue.length) {
    visit(flood, flood.queue[flood.next++], isOpen);
    if ((flood.next & 31) === 0 && performance.now() > until) return false;
  }
  return true;
};

export const downhill = ({ far }: Pick<Flood, 'far'>, cell: number) => {
  const [column, row] = columnAndRow(cell);
  let best = cell;
  for (const [dx, dy] of STEPS) {
    if (!inside(column + dx, row + dy)) continue;
    const next = (row + dy) * WIDTH + column + dx;
    if (far[next] < far[best]) best = next;
  }
  return best;
};
