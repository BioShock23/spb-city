// @ts-nocheck
import { clamp } from '../shared/math.ts';
import { BATTLE, CITY, keyOf, MEDKIT } from './crates/grid.ts';
import { createBeams, GREEN, YELLOW } from './crates/beams.ts';
import { createLayer } from './crates/layer.ts';

const REMEMBERED = 400;
const GROWTH = 330;

/** around: сколько клеток видно в каждую сторону. visible: дальше этого ящик слишком мал, чтобы рисовать его целиком. */
const RULES = {
  city: { grid: CITY, around: 2, visible: Infinity, beams: false },
  battle: { grid: BATTLE, around: 5, visible: 100, beams: true },
};

/** Ящики с оружием на улицах: у каждого своя клетка города. Открытый пустует, пока не выйдет срок. */
export const createCrates = (game, meshes, { battle = false } = {}) => {
  const { grid, around, visible, beams } = RULES[battle ? 'battle' : 'city'];
  const limit = (around * 2 + 1) ** 2;
  const layers = Object.entries(meshes).map(([weapon, createMesh]) => ({ weapon, show: createLayer(createMesh, limit) }));
  const showBeams = beams && createBeams(limit);
  const known = new Map();
  const emptyUntil = new Map();
  let cells = [];
  let center = '';
  let near = [];
  let time = 0;
  let yards = false;

  const isFull = (cell) => (emptyUntil.get(keyOf(cell)) ?? 0) <= time;
  const distance = ({ x, y }) => Math.hypot(x - game.player.x, y - game.player.y);

  const at = (cell) => {
    const key = keyOf(cell);
    if (!known.has(key)) known.set(key, grid.placeCrate(game, cell, yards));
    return known.get(key);
  };

  const sizeOf = (crate) => clamp((time - (emptyUntil.get(keyOf(crate)) ?? -GROWTH)) / GROWTH, 0.05, 1);

  const lookAround = () => {
    const here = keyOf(grid.cellAt(game.player.x, game.player.y));
    if (here === center) return;
    center = here;
    cells = grid.cellsAround(game.player.x, game.player.y, around);
    if (known.size <= REMEMBERED) return;
    const needed = new Set(cells.map(keyOf));
    for (const key of known.keys()) if (!needed.has(key)) known.delete(key);
  };

  const settle = () => {
    known.clear();
    near = [];
  };

  return {
    /** Поиск места дорогой, поэтому за кадр добавляется не больше одной клетки. */
    step(now: number) {
      time = now;
      lookAround();
      const fresh = cells.find((cell) => !known.has(keyOf(cell)));
      if (fresh) at(fresh);
      near = cells.map((cell) => known.get(keyOf(cell))).filter((crate) => crate && isFull(crate));
    },
    all: () => near,
    at,
    isFull,
    distance,
    nearest: (suits = () => true) => near.filter(suits).reduce((best, crate) => (!best || distance(crate) < distance(best) ? crate : best), null),
    open(cell, wait: number) {
      emptyUntil.set(keyOf(cell), time + wait);
      near = near.filter(isFull);
    },
    /** Искать места заново: дома дальних кварталов грузятся не сразу, а стоять ящики должны у всех одинаково. */
    settle,
    /** Ставить ли ящики во дворах, а не только на улицах. */
    openYards(open: boolean) {
      if (open === yards) return;
      yards = open;
      settle();
    },
    /** Все ящики снова полны. */
    reset() {
      emptyUntil.clear();
      settle();
    },
    /** shown false: ящиков пока нет, например идёт сбор. */
    draw(kit, shown = true) {
      const seen = shown ? near : [];
      const sized = seen.filter((crate) => distance(crate) < visible).map((crate) => ({ ...crate, size: sizeOf(crate) }));
      for (const { weapon, show } of layers) show(kit, sized.filter((crate) => crate.weapon === weapon));
      if (showBeams) showBeams(kit, seen.map((crate) => ({ ...crate, color: crate.weapon === MEDKIT ? GREEN : YELLOW })));
    },
  };
};
