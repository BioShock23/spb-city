import { FINDS } from '../../src/weapon/modules/stash.ts';
import type { FindName } from '../../src/weapon/modules/stash.ts';
import type { Pack, Stock, Weapon } from '../../src/net/protocol.ts';

/** Чем больше доля, тем чаще попадается, как на сервере, server/src/battle/stock.rs. */
const SHARES: [name: Weapon, share: number][] = [['rifle', 11], ['mp9', 8], ['apc9', 8], ['shotgun', 8], ['scar', 6], ['pistol', 5], ['beretta', 4], ['aa12', 4], ['mrad', 1], ['barrett', 1]];
const MODULES = Object.keys(FINDS) as FindName[];
const GUNS = SHARES.flatMap(([name, share]) => Array<Weapon>(share).fill(name));
const [SIZE, ORIGIN, EDGE] = [50, 2000, 30];
const [FILLED, GUN, KIT] = [0.75, 0.6, 0.4];

const createPack = (random: () => number): Pack => {
  const pick = <Item>(list: readonly Item[]) => list[Math.floor(random() * list.length)];
  const weapons = random() < GUN ? [pick(GUNS)] : [];
  const kits = random() < KIT ? 1 : 0;
  const count = Math.max(pick([0, 0, 1, 1, 2]), weapons.length || kits ? 0 : 1);
  return { weapons, kits, modules: [...new Set(Array.from({ length: count }, () => pick(MODULES)))] };
};

/** Ящики круглого поля боя со случайными вещами. */
export const createStocks = ({ x, y }: { x: number; y: number }, radius: number, random: () => number): Stock[] => {
  const reach = radius + EDGE;
  const indexes = (middle: number) => Array.from({ length: Math.ceil((reach * 2) / SIZE) + 1 }, (_, i) => Math.floor((middle - reach) / SIZE) + ORIGIN + i);
  const middleOf = (index: number) => (index - ORIGIN + 0.5) * SIZE;
  return indexes(x)
    .flatMap((column) => indexes(y).map((row) => ({ column, row })))
    .filter(({ column, row }) => Math.hypot(middleOf(column) - x, middleOf(row) - y) <= reach && random() < FILLED)
    .map((cell, i) => ({ number: i + 1, cell, pack: createPack(random) }));
};
