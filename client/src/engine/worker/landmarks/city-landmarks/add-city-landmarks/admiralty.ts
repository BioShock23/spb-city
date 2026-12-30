import { addTowerColonnade } from './admiralty/colonnade.ts';
import { addGateArch } from './admiralty/gate-arch.ts';
import { addSpire } from './admiralty/spire.ts';
import { addWings } from './admiralty/wings.ts';
import type { MeshBuilder } from '../../../../shared/geometry/mesh-builder.ts';

/** Адмиралтейство */
export function addAdmiralty(mesh: MeshBuilder) {
  addWings(mesh);
  addGateArch(mesh);
  addTowerColonnade(mesh);
  addSpire(mesh);
}
