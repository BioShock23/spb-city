// @ts-nocheck
import { BATTLE, keyOf } from '../../weapon/crates/grid.ts';
import { isGun } from './gun.ts';

const SPARE = 30;
const EVERY = 2;

/** Боевая сетка ящиков, та же, что у игрока. size и ORIGIN как в ней. */
const GRID = { ...BATTLE, size: 50 };
const ORIGIN = 2000;

/** Ящики с оружием на всём поле боя. Место ищется долго, поэтому за пару кадров добавляется одна клетка, начиная с середины. */
export const createBotCrates = (game, ground, { grid = GRID, yards = false } = {}) => {
  const { x, y, radius } = ground.middle;
  const cells = grid.cellsAround(x, y, Math.ceil(radius / grid.size) + 1);
  const known = new Map();
  const opened = new Set();
  let turn = 0;

  const isInside = (crate) => Math.hypot(crate.x - x, crate.y - y) < radius + SPARE;

  /** В клетке посреди воды или за краем поля искать нечего, а поиск там самый долгий. */
  const hasRoom = ({ column, row }) => ground.hasRoom((column - ORIGIN) * grid.size, (row - ORIGIN) * grid.size, grid.size);

  return {
    step() {
      if (!ground.ready || turn++ % EVERY || !cells.length) return;
      const cell = cells.shift();
      if (!hasRoom(cell)) return;
      const crate = grid.placeCrate(game, cell, yards);
      if (crate && isGun(crate.weapon) && isInside(crate) && ground.isReachable(crate.x, crate.y)) known.set(keyOf(crate), crate);
    },
    open: (cell) => opened.add(keyOf(cell)),
    at: (cell) => known.get(keyOf(cell)),
    isFull: (cell) => !opened.has(keyOf(cell)),
    keyOf,
    /** Ещё не открытые. */
    full: () => [...known.values()].filter((crate) => !opened.has(keyOf(crate))),
  };
};
