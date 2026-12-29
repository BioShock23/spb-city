import * as grids from '../../weapon/crates/grid.js';
import { isGun } from './gun.js';

const SPARE = 30;
const EVERY = 2;

/** Сетка ящиков та же, что у игрока: боевая, если она есть, иначе городская. Отсюда она попадает к ботам. */
const battle = grids['BATTLE'];
const { cellsAround, placeCrate } = battle ?? grids;
const GRID = { cellsAround, placeCrate, size: battle ? 50 : 90 };
const ORIGIN = 2000;
const { keyOf } = grids;

/** Ящики с оружием на всём поле боя. Место ищется долго, поэтому за пару кадров добавляется одна клетка, начиная с середины. */
export const createBotCrates = (game, ground, grid = GRID) => {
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
      const crate = grid.placeCrate(game, cell);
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
