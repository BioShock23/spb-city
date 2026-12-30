import { addChurchWindow, addWindowedDrum, churchGold, greenRoof, plinthGranite, whiteStone } from '../kit.ts';
import { HISTORIC_RADIANS_PER_DEGREE, addPortico } from './portico.ts';
import type { MeshBuilder } from '../../../../shared/geometry/mesh-builder.ts';

/** костёл святой Екатерины на Невском */
export const addCatherineChurch = (mesh: MeshBuilder) => {
  const catherineYellow = [236, 214, 150];
  mesh.at(738.4, -381.1, 76);
  mesh
    .box(2, 0, 0, 56, 18, 24, 15, catherineYellow)
    .box(4, 0, 0, 16, 18, 39, 15, catherineYellow)
    .box(2, 18, 0, 57, 0.9, 25, 15, whiteStone)
    .box(4, 18, 0, 17, 0.9, 40, 15, whiteStone)
    .box(2, 18.9, 0, 54, 0.5, 22, 3, greenRoof);
  mesh.at(738.4, -381.1, -14);
  mesh
    .arch(0, 0, 29, 16, 21, 4, 8.6, 17, 15, catherineYellow)
    .box(0, 21, 29, 17.4, 1, 5, 15, whiteStone)
    .box(0, 22, 29, 14, 2.6, 3, 15, catherineYellow)
    .box(0, 0, 26.9, 8.6, 17, 0.2, 15, [214, 190, 130]);
  for (const side of [1, -1]) {
    mesh
      .box(side * 5.6, 0, 31.6, 2.2, 0.6, 2.2, 2, plinthGranite)
      .col(side * 5.6, 0.6, 31.6, 0.7, 15.6, 15, whiteStone)
      .box(side * 5.6, 16.2, 31.2, 2.4, 1.4, 2.6, 15, whiteStone);
    mesh.man(side * 4.6, 24.6, 29, 2.6, 15, whiteStone);
    addChurchWindow(mesh, side * 10, 3, 24.1, 1.8, 5, 0);
    addChurchWindow(mesh, side * 10, 11, 24.1, 1.8, 4, 0);
  }
  addChurchWindow(mesh, 0, 8, 27.1, 3.6, 6.4, 0);
  mesh.box(0, 0.4, 27.1, 3, 5, 0.3, 18, [70, 52, 40]);
  mesh.at(738.4, -381.1, 76);
  addWindowedDrum(mesh, 4, 19, 0, 7, 9, catherineYellow, 12);
  mesh
    .dome(4, 28, 0, 7.6, 7.4, 3, [92, 116, 108], {
      segments: 32,
    })
    .lathe(
      4,
      35.2,
      0,
      [
        [1.4, 0],
        [1.4, 2.6],
        [1.8, 2.8],
        [0.1, 4.4],
      ],
      15,
      whiteStone,
      {
        segments: 12,
      },
    )
    .cross(4, 39.4, 0, 1.8);
  mesh.solid(2, 0, 56, 24).solid(4, 0, 16, 39);
};

/** армянская церковь на Невском */
export const addArmenianChurch = (mesh: MeshBuilder) => {
  const armenianBlue = [126, 178, 206];
  mesh.at(919.1, -408.8, -14);
  mesh
    .box(0, 0, 0, 30, 13.4, 16, 15, armenianBlue)
    .box(0, 0, 0, 30.4, 1, 16.4, 2, plinthGranite)
    .box(0, 13.4, 0, 31, 0.9, 17, 15, whiteStone);
  for (const side of [1, -1]) {
    for (const x of [8, 12.6]) {
      addChurchWindow(mesh, side * x, 2.4, 8.05, 1.5, 4, 0);
      addChurchWindow(mesh, side * x, 8.4, 8.05, 1.4, 2.6, 0);
    }
  }
  addChurchWindow(mesh, 0, 1, 8.05, 2.2, 5, 0);
  addPortico(
    mesh,
    919.1 + 8.05 * Math.cos(-104 * HISTORIC_RADIANS_PER_DEGREE),
    -408.8 + 8.05 * Math.sin(-104 * HISTORIC_RADIANS_PER_DEGREE),
    -104,
    {
      columnCount: 4,
      w: 12,
      columnHeight: 11,
      wallColor: armenianBlue,
      depth: 3.4,
      pedimentHeight: 3.2,
      r: 0.6,
    },
  );
  mesh.at(919.1, -408.8, -14);
  addWindowedDrum(mesh, 0, 14.3, 0, 3.6, 5, armenianBlue, 8);
  mesh
    .dome(0, 19.3, 0, 3.9, 3.6, 3, [96, 112, 112], {
      segments: 24,
    })
    .lathe(
      0,
      22.8,
      0,
      [
        [0.7, 0],
        [0.7, 1.6],
        [0.1, 2.6],
      ],
      11,
      churchGold,
      {
        segments: 8,
      },
    )
    .cross(0, 25.6, 0, 1.2)
    .solid(0, 0, 30, 16);
};
