import { FOUND, MEDKIT } from './crates/grid.js';
import { buildCrate, layOnCrate } from './models/crate.js';
import { BUILDERS } from './models/guns.js';
import { buildMedkit } from './models/medkit.js';
import { standardParts } from './modules.js';

/** Сетки одного вида считаются один раз: они нужны и видеокарте, и значкам модулей. */
const once = (build) => {
  const built = {};
  return (name) => (built[name] ??= build(name));
};

export const createWeaponModels = (gunModels) => ({
  parts: once((name) => BUILDERS[name](gunModels[name])),
  ...Object.fromEntries(Object.entries(BUILDERS).map(([name, build]) => [name, () => build(gunModels[name])])),
  /** Ящики по виду оружия, которое лежит сверху. */
  crates: (found = FOUND) =>
    Object.fromEntries(found.map((name) => [name, name === MEDKIT ? buildMedkit : () => [...buildCrate(), ...layOnCrate(gunModels[name], standardParts(name))]])),
});
