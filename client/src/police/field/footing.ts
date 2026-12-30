import { CELL } from './grid.ts';
import type { Game } from '../../engine/page/boot/startup/game-object.ts';

const REMEMBER = 40000;
const STRIDE = 0.7;

export type Footing = ReturnType<typeof createFooting>;

/** Где можно стоять и пройти по прямой. Ответы по клеткам запоминает. */
export const createFooting = (game: Pick<Game, 'isInsideBuilding' | 'inSol' | 'ground'>) => {
  const known = new Map<string, boolean>();

  const standable = (x: number, y: number, height: number) => !game.isInsideBuilding(x, y) && !game.inSol(x, y) && game.ground(x, y, height + 1) !== null;

  const isOpen = (column: number, row: number, height: number) => {
    const key = `${column}/${row}/${height > 2 ? 1 : 0}`;
    const before = known.get(key);
    if (before !== undefined) return before;
    if (known.size > REMEMBER) known.clear();
    const answer = standable((column + 0.5) * CELL, (row + 0.5) * CELL, height);
    known.set(key, answer);
    return answer;
  };

  const isClear = ([x, y]: number[], [tx, ty]: number[], height: number) => {
    const count = Math.ceil(Math.hypot(tx - x, ty - y) / STRIDE);
    for (let i = 1; i <= count; i++) if (!standable(x + ((tx - x) * i) / count, y + ((ty - y) * i) / count, height)) return false;
    return true;
  };

  return { standable, isOpen, isClear };
};
