import { addTowerColonnade } from './admiralty/colonnade.js';
import { addGateArch } from './admiralty/gate-arch.js';
import { addSpire } from './admiralty/spire.js';
import { addWings } from './admiralty/wings.js';

/** Адмиралтейство */
export function addAdmiralty(mesh) {
  addWings(mesh);
  addGateArch(mesh);
  addTowerColonnade(mesh);
  addSpire(mesh);
}
