import { BATTLE, keyOf } from '../../weapon/crates/grid.ts';
import { isGun } from './gun.ts';
import type { WeaponName } from '../../weapon/catalog.ts';
import type { Cell, Crate, CrateGrid } from '../../weapon/crates/grid.ts';
import type { Ground, Point } from './ground.ts';

export type BotCrates = ReturnType<typeof createBotCrates>;

/** ящик с оружием, без аптечки */
export interface GunCrate extends Crate {
  weapon: WeaponName;
}

/** сетка ящиков; size: сторона клетки в метрах */
export type BotGrid = Pick<CrateGrid, 'cellsAround' | 'placeCrate'> & { size: number };

type CrateGame = Parameters<CrateGrid['placeCrate']>[0];

const SPARE = 30;
const CELLS_STEP = 4;

/** Боевая сетка ящиков, та же, что у игрока. size и ORIGIN как в ней. */
const GRID = { ...BATTLE, size: 50 };
const ORIGIN = 2000;

/** Ящики с оружием на всём поле боя. Место ищется долго, поэтому за кадр добавляется несколько клеток, начиная с середины. */
export const createBotCrates = (game: CrateGame, ground: Ground, { grid = GRID, yards = false }: { grid?: BotGrid; yards?: boolean } = {}) => {
  const { x, y, radius } = ground.middle;
  const cells = grid.cellsAround(x, y, Math.ceil(radius / grid.size) + 1);
  const known = new Map<string, GunCrate>();
  const opened = new Set<string>();

  const isInside = (crate: Point) => Math.hypot(crate.x - x, crate.y - y) < radius + SPARE;

  /** В клетке посреди воды или за краем поля искать нечего, а поиск там самый долгий. */
  const hasRoom = ({ column, row }: Cell) => ground.hasRoom((column - ORIGIN) * grid.size, (row - ORIGIN) * grid.size, grid.size);

  const learn = (cell: Cell) => {
    if (!hasRoom(cell)) return;
    const crate = grid.placeCrate(game, cell, yards);
    if (crate && isGun(crate.weapon) && isInside(crate) && ground.isReachable(crate.x, crate.y)) known.set(keyOf(crate), crate as GunCrate);
  };

  return {
    step() {
      if (ground.ready) cells.splice(0, CELLS_STEP).forEach(learn);
    },
    /** Все ли ящики уже найдены. */
    get ready() {
      return ground.ready && !cells.length;
    },
    open: (cell: Cell) => opened.add(keyOf(cell)),
    at: (cell: Cell) => known.get(keyOf(cell)),
    isFull: (cell: Cell) => !opened.has(keyOf(cell)),
    keyOf,
    /** Ещё не открытые. */
    full: () => [...known.values()].filter((crate) => !opened.has(keyOf(crate))),
  };
};
