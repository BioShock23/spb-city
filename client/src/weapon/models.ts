// @ts-nocheck
import { FOUND, MEDKIT } from './crates/grid.ts';
import { buildCrate, layOnCrate } from './models/crate.ts';
import { BUILDERS } from './models/guns.ts';
import { buildMedkit } from './models/medkit.ts';
import { standardParts } from './modules.ts';

/** Сетки одного вида считаются один раз: они нужны и видеокарте, и значкам модулей. */
const once = (build) => {
  const built = {};
  return (name: number) => (built[name] ??= build(name));
};

export const createWeaponModels = (gunModels) => ({
  parts: once((name: number) => BUILDERS[name](gunModels[name])),
  ...Object.fromEntries(Object.entries(BUILDERS).map(([name, build]) => [name, () => build(gunModels[name])])),
  /** Ящики по виду оружия, которое лежит сверху. */
  crates: (found = FOUND) =>
    Object.fromEntries(found.map((name) => [name, name === MEDKIT ? buildMedkit : () => [...buildCrate(), ...layOnCrate(gunModels[name], standardParts(name))]])),
});
