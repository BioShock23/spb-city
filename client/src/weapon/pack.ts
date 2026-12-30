import type { Pack } from '../net/protocol.ts';

export const NOTHING: Pack = { weapons: [], kits: 0, modules: [] };

export const isEmpty = ({ weapons, kits, modules }: Pack) => !weapons.length && !kits && !modules.length;

/** Что останется, если забрать got. */
export const without = ({ weapons, kits, modules }: Pack, got: Pack): Pack => ({
  weapons: weapons.filter((name) => !got.weapons.includes(name)),
  kits: Math.max(0, kits - got.kits),
  modules: modules.filter((name) => !got.modules.includes(name)),
});

export const together = (packs: Pack[]): Pack => ({
  weapons: packs.flatMap(({ weapons }) => weapons),
  kits: packs.reduce((sum, { kits }) => sum + kits, 0),
  modules: packs.flatMap(({ modules }) => modules),
});
