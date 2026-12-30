import { pedestalGranite } from '../kit.ts';
import type { MeshBuilder } from '../../../../shared/geometry/mesh-builder.ts';

/** фасад концертного зала «Октябрьский» */
export function addOktyabrskyConcertHall(mesh: MeshBuilder) {
  mesh
    .at(2738.7, -370.8, -119.7)
    .box(0, 0, 0.4, 67, 16.6, 0.8, 18, [50, 60, 70], 240)
    .box(0, 16.4, 1.2, 70, 1.9, 3.6, 15, [232, 228, 218])
    .box(0, 0, 1.6, 68, 0.6, 3.4, 2, pedestalGranite);
  for (let i = 0; i <= 22; i++) {
    mesh.box(-33 + i * 3, 0.6, 1.6, 0.5, 15.9, 1.5, 15, [232, 228, 218]);
  }
}
