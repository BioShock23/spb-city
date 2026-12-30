import { addChurch } from '../add-church.ts';
import { addChurchWindow, churchGold, plinthGranite, whiteStone } from '../kit.ts';
import { orthodoxChurches } from '../orthodox-churches.ts';
import type { MeshBuilder } from '../../../../shared/geometry/mesh-builder.ts';
import type { ChurchSpec } from '../add-church.ts';

/** ярусная колокольня сбоку от входа */
const addTieredBellTower = (mesh: MeshBuilder, side: number, bodyLength: number, width: number, church: ChurchSpec) => {
  const x = -bodyLength / 2 + 5.4;
  const z = side * (width / 2 - 9.6);
  let y = 0;
  for (const [size, height] of [
    [10, 25],
    [8, 10],
    [6.4, 9],
  ]) {
    mesh.box(x, y, z, size, height, size, 15, church.wallColor).box(x, y + height - 0.8, z, size + 1, 0.8, size + 1, 15, whiteStone);
    if (y) {
      for (const face of [1, -1]) {
        addChurchWindow(mesh, x, y + 2, z + face * (size / 2 + 0.02), 2, height - 4.4, 0);
        addChurchWindow(mesh, x + face * (size / 2 + 0.02), y + 2, z, 2, height - 4.4, 1);
      }
    }
    y += height;
  }
  mesh
    .dome(x, y, z, 3.2, 3.4, 3, [104, 112, 112], {
      segments: 18,
    })
    .lathe(
      x,
      y + 3.2,
      z,
      [
        [0.6, 0],
        [0.5, 1.4],
        [0.06, 6],
      ],
      11,
      churchGold,
      {
        segments: 8,
      },
    );
};

/** портик между колокольнями */
const addPorticoBetweenTowers = (mesh: MeshBuilder, bodyLength: number) => {
  mesh
    .box(-bodyLength / 2 - 1, 0, 0, 4, 0.5, 15, 2, plinthGranite)
    .cols(-bodyLength / 2 - 1.6, -6, -bodyLength / 2 - 1.6, 6, 6, 0.5, 0.8, 15, 15, whiteStone);
  mesh
    .box(-bodyLength / 2 - 1, 15.5, 0, 3.4, 2, 15, 15, whiteStone)
    .addPediment(-bodyLength / 2 - 1, 17.5, 0, 16, 3.6, 3.6, 15, whiteStone, Math.PI / 2);
};

/** православные храмы, у части по две колокольни */
export const addOrthodoxChurches = (mesh: MeshBuilder) => {
  for (const [x, y, heading, bodyLength, width, church] of orthodoxChurches) {
    addChurch(mesh, x, y, heading, bodyLength, width, church);
    if (church.twin) {
      for (const side of [1, -1]) {
        addTieredBellTower(mesh, side, bodyLength, width, church);
        if (side > 0) {
          addPorticoBetweenTowers(mesh, bodyLength);
        }
      }
    }
  }
};
