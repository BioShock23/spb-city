import { buildCrate, layOnCrate } from './models/crate.js';
import { buildPistol, buildRifle, buildShotgun } from './models/guns.js';

export const createWeaponModels = (gunModels) => ({
  pistol: () => buildPistol(gunModels.pistol),
  rifle: () => buildRifle(gunModels.rifle),
  shotgun: () => buildShotgun(gunModels.shotgun),
  /** Ящики по виду оружия, которое лежит сверху. */
  crates: () => Object.fromEntries(['rifle', 'shotgun'].map((name) => [name, [...buildCrate(), ...layOnCrate(gunModels[name])]])),
});
