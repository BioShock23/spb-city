import { BATTLE, keyOf } from '../../weapon/crates/grid.ts';
import { isEmpty, mainOf } from '../../weapon/pack.ts';
import type { Pack, Stock } from '../../net/protocol.ts';
import type { Cell, CrateGrid, PackedCrate } from '../../weapon/crates/grid.ts';
import type { Ground, Point } from './ground.ts';

export type BotCrates = ReturnType<typeof createBotCrates>;

/** сетка ящиков */
export type BotGrid = Pick<CrateGrid, 'placeCrate'>;

type CrateGame = Parameters<CrateGrid['placeCrate']>[0];

const SPARE = 30;
const CELLS_STEP = 4;

/** Боевая сетка ящиков, та же, что у игрока. SIZE и ORIGIN как в ней. */
const SIZE = 50;
const ORIGIN = 2000;

/** Ящики на всём поле боя, что в них, говорит сервер. Место ищется долго, поэтому за кадр добавляется несколько клеток, начиная с середины. */
export const createBotCrates = (game: CrateGame, ground: Ground, stocks: readonly Stock[], grid: BotGrid = BATTLE) => {
  const { x, y, radius } = ground.middle;
  const cornerOf = ({ column, row }: Cell) => ({ x: (column - ORIGIN) * SIZE, y: (row - ORIGIN) * SIZE });
  const away = (spot: Point) => Math.hypot(spot.x - x, spot.y - y);
  const waiting = [...stocks].sort((a, b) => away(cornerOf(a.cell)) - away(cornerOf(b.cell)));
  const known = new Map<number, PackedCrate>();

  const isInside = (crate: Point) => away(crate) < radius + SPARE;

  /** В клетке посреди воды или за краем поля искать нечего, а поиск там самый долгий. */
  const hasRoom = (cell: Cell) => {
    const corner = cornerOf(cell);
    return ground.hasRoom(corner.x, corner.y, SIZE);
  };

  const learn = ({ number, cell, pack }: Stock) => {
    if (!hasRoom(cell)) return;
    const place = grid.placeCrate(game, cell);
    if (!place || !isInside(place) || !ground.isReachable(place.x, place.y)) return;
    known.set(number, { ...place, number, pack, weapon: mainOf(pack) });
  };

  return {
    step() {
      if (ground.ready) waiting.splice(0, CELLS_STEP).forEach(learn);
    },
    /** Все ли ящики уже найдены. */
    get ready() {
      return ground.ready && !waiting.length;
    },
    /** Теперь в ящике осталось pack. */
    change(number: number, pack: Pack) {
      const crate = known.get(number);
      if (crate) Object.assign(crate, { pack, weapon: mainOf(pack) });
    },
    keyOf,
    /** В которых ещё что-то есть. */
    full: () => [...known.values()].filter(({ pack }) => !isEmpty(pack)),
  };
};
