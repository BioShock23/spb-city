import { createBeams, ORANGE } from './crates/beams.ts';
import { createLayer } from './crates/layer.ts';
import { buildBag } from './models/bag.ts';
import type { DrawKit } from '../world/instances.ts';
import type { WeaponName } from './catalog.ts';

/** сумка погибшего */
export interface LyingBag {
  number: number;
  weapon: WeaponName;
  x: number;
  y: number;
  height: number;
}

export type Bags = ReturnType<typeof createBags>;

const LIMIT = 40;
const TURN = 2.4;

/** Сумки погибших, которые ещё лежат: { number, weapon, x, y, height }. */
export const createBags = () => {
  const lying = new Map<number, LyingBag>();
  const showBags = createLayer(buildBag, LIMIT);
  const showBeams = createBeams(LIMIT);
  return {
    all: () => [...lying.values()],
    has: (number: number) => lying.has(number),
    add: (bag: LyingBag) => lying.set(bag.number, bag),
    remove(number: number) {
      const bag = lying.get(number);
      lying.delete(number);
      return bag;
    },
    reset: () => lying.clear(),
    draw(kit: DrawKit) {
      const bags = [...lying.values()].slice(-LIMIT);
      showBags(kit, bags.map((bag) => ({ ...bag, yaw: bag.number * TURN, size: 1 })));
      showBeams(kit, bags.map((bag) => ({ ...bag, color: ORANGE })));
    },
  };
};
