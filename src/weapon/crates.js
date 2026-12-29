import { clamp } from '../shared/math.js';
import { cellsAround, keyOf, placeCrate } from './crates/grid.js';
import { createLayer } from './crates/layer.js';

const AROUND = 2;
const LIMIT = (AROUND * 2 + 1) ** 2;
const REMEMBERED = 400;
const GROWTH = 330;

/** Ящики с оружием на улицах: у каждого своя клетка города. Открытый пустует, пока не выйдет срок. */
export const createCrates = (game, meshes) => {
  const layers = Object.entries(meshes).map(([weapon, createMesh]) => ({ weapon, show: createLayer(createMesh, LIMIT) }));
  const known = new Map();
  const emptyUntil = new Map();
  let near = [];
  let time = 0;

  const isFull = (cell) => (emptyUntil.get(keyOf(cell)) ?? 0) <= time;
  const distance = ({ x, y }) => Math.hypot(x - game.pl.x, y - game.pl.y);

  const at = (cell) => {
    const key = keyOf(cell);
    if (!known.has(key)) known.set(key, placeCrate(game, cell));
    return known.get(key);
  };

  const sizeOf = (crate) => clamp((time - (emptyUntil.get(keyOf(crate)) ?? -GROWTH)) / GROWTH, 0.05, 1);

  return {
    /** Поиск места дорогой, поэтому за кадр добавляется не больше одной клетки. */
    step(now) {
      time = now;
      if (known.size > REMEMBERED) known.clear();
      const cells = cellsAround(game.pl.x, game.pl.y, AROUND);
      const fresh = cells.find((cell) => !known.has(keyOf(cell)));
      if (fresh) at(fresh);
      near = cells.map((cell) => known.get(keyOf(cell))).filter((crate) => crate && isFull(crate));
    },
    all: () => near,
    at,
    isFull,
    distance,
    nearest: (suits = () => true) => near.filter(suits).reduce((best, crate) => (!best || distance(crate) < distance(best) ? crate : best), null),
    open(cell, wait) {
      emptyUntil.set(keyOf(cell), time + wait);
      near = near.filter(isFull);
    },
    draw(kit) {
      const sized = near.map((crate) => ({ ...crate, size: sizeOf(crate) }));
      for (const { weapon, show } of layers) show(kit, sized.filter((crate) => crate.weapon === weapon));
    },
  };
};
