import { addInscription } from '../../../shared/geometry/lettering.ts';
import { extrudeOutline } from '../../../shared/landmarks/fortress-details.ts';
import { placeBetween } from './place-between.ts';
import type { MeshBuilder } from '../../../shared/geometry/mesh-builder.ts';

/** фасад Сытного рынка с аркой и вывеской */
export const addSytnyMarket = (mesh: MeshBuilder) => {
  const marketWall = [208, 198, 190];
  const marketRed = [204, 160, 150];
  const marketWidth = placeBetween(mesh, [-320, 1956], [-364.2, 2045]);
  for (let i = 0; i <= 16; i++) {
    const x = (i / 16 - 0.5) * (marketWidth - 1.2);
    if (Math.abs(x) > 5) {
      mesh.box(x, 0, 0.1, 1.2, 8.3, 0.5, 15, marketRed);
    }
  }
  mesh.box(0, 8.3, 0.2, marketWidth + 0.6, 0.4, 0.9, 15, marketRed);
  mesh
    .box(0, 5.9, 0.5, 8.4, 6.8, 1.6, 15, marketWall)
    .arch(0, 0, 0.7, 8.4, 5.9, 2, 3.4, 5.2, 15, marketRed, {
      trimColor: marketRed,
    })
    .box(0, 12.7, 0.5, 9.2, 0.5, 2.6, 15, marketRed)
    .box(0, 8.8, 1.34, 2, 2.9, 0.1, 18, [52, 62, 74])
    .box(0, 0, 0.12, 3.4, 5, 0.1, 18, [40, 40, 42])
    .box(0, 0, 1.9, 3.4, 0.35, 0.8, 2, [150, 146, 140]);
  for (const side of [1, -1]) {
    mesh.box(side * 3.4, 5.9, 0.6, 1.5, 6.8, 1.7, 15, marketRed);
  }
  const clockArch = [];
  for (let i = 0; i <= 10; i++) {
    clockArch.push([Math.cos((i * Math.PI) / 10) * 1.6, 3.7 + Math.sin((i * Math.PI) / 10) * 1.45]);
  }
  extrudeOutline(mesh, clockArch, 1.1, 1.3, [226, 206, 70]);
  addInscription(mesh, 'СЫТНЫЙ', [0, 4.25, 1.33], [1, 0, 0], [0, 0, 1], 0.38, 17, [70, 60, 40]);
  addInscription(mesh, 'РЫНОК', [0, 3.8, 1.33], [1, 0, 0], [0, 0, 1], 0.38, 17, [70, 60, 40]);
};
