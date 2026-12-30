import { MEDKIT, MODULE } from './crates/grid.ts';
import type { Pack, Weapon } from '../net/protocol.ts';
import type { CrateKind } from './crates/grid.ts';

export const NOTHING: Pack = { weapons: [], kits: 0, modules: [] };

export const isEmpty = ({ weapons, kits, modules }: Pack) => !weapons.length && !kits && !modules.length;

/** Что видно снаружи: оружие главнее аптечек, аптечки главнее модулей. */
export const mainOf = ({ weapons: [gun], kits }: Pack): CrateKind => (gun && gun !== 'empty' ? gun : kits ? MEDKIT : MODULE);

/** Что останется, если забрать got. */
export const without = ({ weapons, kits, modules }: Pack, got: Pack): Pack => ({
  weapons: weapons.filter((name) => !got.weapons.includes(name)),
  kits: Math.max(0, kits - got.kits),
  modules: modules.filter((name) => !got.modules.includes(name)),
});

/** Что останется, если забрать got и оставить взамен своё оружие left. */
export const exchange = (pack: Pack, got: Pack, left: Weapon): Pack => {
  const rest = without(pack, got);
  return left === 'empty' || rest.weapons.includes(left) ? rest : { ...rest, weapons: [...rest.weapons, left] };
};

export const together = (packs: Pack[]): Pack => ({
  weapons: packs.flatMap(({ weapons }) => weapons),
  kits: packs.reduce((sum, { kits }) => sum + kits, 0),
  modules: packs.flatMap(({ modules }) => modules),
});
