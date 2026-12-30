import { addBellTowers } from './saint-isaacs-cathedral/bell-towers.ts';
import { addBody, addFacadeSides } from './saint-isaacs-cathedral/body.ts';
import { addDome } from './saint-isaacs-cathedral/dome.ts';
import { addMainPortico, addSidePortico } from './saint-isaacs-cathedral/porticoes.ts';
import type { MeshBuilder } from '../../../../shared/geometry/mesh-builder.ts';

/** Исаакиевский собор */
export function addSaintIsaacsCathedral(mesh: MeshBuilder) {
  mesh.at(-538.5, -552.3, 36.6);
  addBody(mesh);
  for (const turn of [0, 180]) {
    mesh.at(-538.5, -552.3, 36.6 + turn);
    addFacadeSides(mesh);
    addMainPortico(mesh);
    mesh.at(-538.5, -552.3, 36.6 + turn + 90);
    addSidePortico(mesh);
    addBellTowers(mesh, turn);
  }
  mesh.at(-538.5, -552.3, 36.6);
  addDome(mesh);
  mesh.solid(0, 0, 82, 54).solid(0, 0, 48, 80);
}
