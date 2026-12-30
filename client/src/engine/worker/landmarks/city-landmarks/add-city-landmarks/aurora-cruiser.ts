import { lampGold } from './colors.ts';
import { addAnchor, addBoats, addBridge, addCabins, addVents } from './aurora-cruiser/deck.ts';
import { addFunnels, addMasts, addRigging } from './aurora-cruiser/funnels-and-masts.ts';
import { addDeckGuns, addSideGuns } from './aurora-cruiser/guns.ts';
import { addHull, addPortholes, addSideRailings } from './aurora-cruiser/hull.ts';
import type { MeshBuilder } from '../../../../shared/geometry/mesh-builder.ts';

/** крейсер «Аврора» */
export function addAuroraCruiser(mesh: MeshBuilder) {
  mesh.at(1227.3, 1823.5, -66);
  addHull(mesh);
  for (const side of [1, -1]) {
    addPortholes(mesh, side);
    addSideRailings(mesh, side);
    addSideGuns(mesh, side);
    addBoats(mesh, side);
    addVents(mesh, side);
    addAnchor(mesh, side);
  }
  addDeckGuns(mesh);
  addBridge(mesh);
  addCabins(mesh);
  addFunnels(mesh);
  addMasts(mesh);
  addRigging(mesh);
  mesh.ball(60.9, 7.4, 0, 0.5, 0.9, 0.45, 11, lampGold).solid(0, 0, 122, 13);
}
