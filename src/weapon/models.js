import { buildCrate } from './models/crate.js';
import { buildPistol, buildRifle, buildShotgun } from './models/guns.js';

export const createWeaponModels = (gunModels) => ({
  pistol: () => buildPistol(gunModels.pistol),
  rifle: () => buildRifle(gunModels.rifle),
  shotgun: () => buildShotgun(gunModels.shotgun),
  crate: buildCrate,
});
