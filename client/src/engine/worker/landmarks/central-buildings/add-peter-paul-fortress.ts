import { alignToEdge } from '../famous-buildings/kit.ts';
import { addFlatPolygon, addMedallion } from '../../../shared/geometry/relief-primitives.ts';
import { addPediment, archOutline } from '../facade-kit/kit.ts';
import { windowSlate } from './kit.ts';
import type { MeshBuilder } from '../../../shared/geometry/mesh-builder.ts';

/** Петровские ворота, колокольня собора и кромка стен крепости */
export function addPeterPaulFortress(mesh: MeshBuilder) {
  const gateStone = [176, 174, 166];
  const towerCream = [236, 234, 226];
  const nicheDark = [52, 46, 42];
  const rampartStone = [122, 112, 104];
  const gateStart = [121.8, 1115.6];
  const gateEnd = [219, 1200.4];
  alignToEdge(mesh, gateStart, gateEnd);
  const frontProbe = mesh.w(0, 9);
  const centerProbe = mesh.w(0, 0);
  if (frontProbe[0] < centerProbe[0]) {
    alignToEdge(mesh, gateEnd, gateStart);
  }
  mesh.box(0, 0, 0.5, 13.5, 1, 5.4, 2, gateStone).box(0, 1, 0.2, 12.6, 9.6, 2.6, 16, gateStone);
  for (const side of [1, -1]) {
    for (const columnX of [3.2, 5.2]) {
      mesh.box(side * columnX, 1, 2.4, 1.5, 1.4, 1.5, 16, gateStone).col(side * columnX, 2.4, 2.4, 0.55, 6.6, 16, gateStone);
      for (const y of [4, 5.6, 7.2]) {
        mesh.box(side * columnX, y, 2.4, 1.35, 0.75, 1.35, 16, gateStone);
      }
    }
    mesh.box(side * 4.2, 1, 1.2, 3.6, 8, 1, 16, gateStone);
  }
  addFlatPolygon(mesh, archOutline(0, 1, 4, 6.6, 2), 1.55, nicheDark);
  for (let i = 0; i < 7; i++) {
    const angle = ((i + 0.5) / 7) * Math.PI;
    mesh.bar(
      Math.cos(angle) * 2.1,
      5.6 + Math.sin(angle) * 2.1,
      1.7,
      Math.cos(angle) * 3,
      5.6 + Math.sin(angle) * 3,
      1.7,
      0.28,
      16,
      gateStone,
    );
  }
  mesh.box(0, 9, 1.6, 13.2, 1.1, 3.8, 16, gateStone).box(0, 10.1, 1.6, 14.2, 0.5, 4.6, 16, gateStone);
  mesh.addPediment(0, 10.6, 1.4, 14.2, 3, 4.4, 16, gateStone);
  addPediment(mesh, 0, 10.6, 14.4, 3.1, 3.7, 4.1, gateStone);
  addMedallion(mesh, 0, 11.7, 3.65, 0.7, 0.8, towerCream, 0.3, 8);
  for (const side of [1, -1]) {
    mesh.ball(side * 6.6, 11.6, 2, 0.6, 0.7, 0.6, 16, gateStone, 8);
  }
  mesh.box(0, 0.2, 14, 9, 0.9, 22, 2, rampartStone);
  for (const side of [1, -1]) {
    mesh.box(side * 4.3, 1.1, 14, 0.5, 0.9, 22, 2, rampartStone);
    mesh.box(side * 4.3, 1.1, 25, 1.2, 1.7, 1.2, 2, rampartStone);
  }
  mesh.at(102.2, 1044.4, 20);
  const towerBaseProfile = [
    [6.1, 0],
    [6.1, 9.5],
    [6.5, 9.7],
    [6.5, 10.2],
    [5.9, 10.4],
  ];
  mesh.lathe(0, 0, 0, towerBaseProfile, 15, towerCream, {
    segments: 8,
    flat: 1,
  });
  let tierY = 10.4;
  for (const [radius, tierHeight] of [
    [5.4, 2],
    [4.4, 1.9],
    [3.4, 1.8],
    [2.5, 3.4],
  ]) {
    mesh.lathe(
      0,
      tierY,
      0,
      [
        [radius, 0],
        [radius, tierHeight - 0.5],
        [radius + 0.35, tierHeight - 0.4],
        [radius + 0.35, tierHeight],
        [radius - 0.6, tierHeight + 0.25],
      ],
      15,
      towerCream,
      {
        segments: 8,
        flat: 1,
      },
    );
    tierY += tierHeight;
  }
  for (let i = 0; i < 8; i++) {
    const angle = ((i + 0.5) / 8) * 6.2832;
    mesh.bar(
      Math.cos(angle) * 2.33,
      tierY - 2.6,
      Math.sin(angle) * 2.33,
      Math.cos(angle) * 2.33,
      tierY - 1,
      Math.sin(angle) * 2.33,
      0.4,
      18,
      windowSlate,
    );
  }
  mesh
    .lathe(
      0,
      tierY,
      0,
      [
        [2.6, 0],
        [1.7, 0.8],
        [1.1, 2],
        [1, 2.4],
        [1.1, 2.6],
        [0.3, 3.6],
        [0.12, 4],
      ],
      15,
      towerCream,
      {
        segments: 8,
      },
    )
    .bar(0, tierY + 3.8, 0, 0, tierY + 15, 0, 0.12, 17, [210, 210, 206]);
  mesh.at(0, 0);
  const wallPath = [
    [-172.8, 1000],
    [-100, 1023.6],
    [-97.6, 1058.4],
    [29.4, 1065.6],
    [41, 1037.2],
    [110.2, 1024.8],
    [144, 1081.4],
    [121.8, 1115.6],
    [219, 1200.4],
    [247.4, 1179],
    [325.2, 1216.8],
  ];
  for (let i = 0; i < wallPath.length - 1; i++) {
    mesh.bar(wallPath[i][0], 10.1, -wallPath[i][1], wallPath[i + 1][0], 10.1, -wallPath[i + 1][1], 0.32, 16, rampartStone);
  }
  return mesh;
}
