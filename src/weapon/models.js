import { FOUND } from './crates/grid.js';
import { buildCrate, layOnCrate } from './models/crate.js';
import { BUILDERS } from './models/guns.js';

export const createWeaponModels = (gunModels) => ({
  ...Object.fromEntries(Object.entries(BUILDERS).map(([name, build]) => [name, () => build(gunModels[name])])),
  /** Ящики по виду оружия, которое лежит сверху. */
  crates: () => Object.fromEntries(FOUND.map((name) => [name, () => [...buildCrate(), ...layOnCrate(gunModels[name])]])),
});
