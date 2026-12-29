// @ts-nocheck
import { addTowerColonnade } from './admiralty/colonnade.ts';
import { addGateArch } from './admiralty/gate-arch.ts';
import { addSpire } from './admiralty/spire.ts';
import { addWings } from './admiralty/wings.ts';

/** Адмиралтейство */
export function addAdmiralty(mesh) {
  addWings(mesh);
  addGateArch(mesh);
  addTowerColonnade(mesh);
  addSpire(mesh);
}
