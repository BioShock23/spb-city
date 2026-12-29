import { FOUND, MEDKIT } from './crates/grid.js';
import { buildCrate, layOnCrate } from './models/crate.js';
import { BUILDERS } from './models/guns.js';
import { buildMedkit } from './models/medkit.js';

export const createWeaponModels = (gunModels) => ({
  ...Object.fromEntries(Object.entries(BUILDERS).map(([name, build]) => [name, () => build(gunModels[name])])),
  /** Ящики по виду оружия, которое лежит сверху. */
  crates: (found = FOUND) =>
    Object.fromEntries(found.map((name) => [name, name === MEDKIT ? buildMedkit : () => [...buildCrate(), ...layOnCrate(gunModels[name])]])),
});
