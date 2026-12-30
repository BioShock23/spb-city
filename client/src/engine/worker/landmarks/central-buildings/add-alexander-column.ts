import { addMedallion, addWallSlab } from '../../../shared/geometry/relief-primitives.ts';
import { addPediment } from '../facade-kit/kit.ts';
import { addLampCandelabrum, addRailingPanel } from './kit.ts';
import type { MeshBuilder } from '../../../shared/geometry/mesh-builder.ts';
import type { QuadCorners } from '../../tiles/tile-geometry.ts';

/** Александровская колонна с ангелом, барельефами, оградой и фонарями */
export function addAlexanderColumn(mesh: MeshBuilder) {
  const graniteGrey = [156, 146, 140];
  const bronzeDark = [74, 70, 60];
  const bronzeLight = [92, 86, 72];
  const graniteRed = [158, 112, 98];
  const monumentTurn = 36;
  const reliefShadow = [58, 54, 46];
  mesh
    .at(0, 0, monumentTurn)
    .box(0, 0.15, 0, 10, 0.45, 10, 2, graniteGrey)
    .box(0, 0.6, 0, 8.8, 0.45, 8.8, 2, graniteGrey)
    .box(0, 1.05, 0, 7.6, 0.5, 7.6, 2, graniteGrey)
    .box(0, 1.55, 0, 6.8, 1.5, 6.8, 16, [150, 104, 92])
    .box(0, 3.05, 0, 6.9, 0.5, 6.9, 23, bronzeDark)
    .box(0, 3.55, 0, 5.9, 4.3, 5.9, 23, bronzeDark)
    .box(0, 7.85, 0, 6.5, 0.35, 6.5, 23, bronzeLight)
    .box(0, 8.2, 0, 7.1, 0.45, 7.1, 23, bronzeDark)
    .box(0, 8.65, 0, 5.2, 0.9, 5.2, 23, bronzeDark);
  for (let i = 0; i < 4; i++) {
    mesh.at(0, 0, monumentTurn + i * 90);
    addWallSlab(mesh, 0, 3.9, 5.2, 3.6, 2.95, 3.02, reliefShadow, 23, 1);
    for (const side of [1, -1]) {
      mesh.man(side * 1.55, 4, 3.12, 1.95, 23, bronzeLight, {
        wing: 0,
      });
      const wingVertex = (x: number, y: number) => mesh.addVertex(x, y, 3.1, 0, 0, 1, 23, bronzeLight, x, y);
      const wingCorners: QuadCorners = [
        wingVertex(side * 1.7, 5.2),
        wingVertex(side * 2.55, 4.6),
        wingVertex(side * 2.45, 6.9),
        wingVertex(side * 1.8, 6.6),
      ];
      if (side > 0) {
        mesh.addQuad(...wingCorners);
      } else {
        mesh.addQuad(wingCorners[1], wingCorners[0], wingCorners[3], wingCorners[2]);
      }
      mesh.ball(side * 2.95, 9.1, 2.95, 0.5, 0.75, 0.5, 23, bronzeLight, 8);
    }
    addMedallion(mesh, 0, 5.5, 3.05, 0.6, 0.85, bronzeLight, 0.16, 12);
    addMedallion(mesh, 0, 5.5, 3.2, 0.35, 0.5, bronzeDark, 0.1, 10);
    addPediment(mesh, 0, 6.4, 1.1, 0.45, 3, 3.2, bronzeLight);
    for (const [x, lean] of [
      [-0.75, 1],
      [0.75, -1],
    ]) {
      mesh.bar(x, 4.1, 3.12, x + lean * 1.6, 7, 3.12, 0.05, 23, bronzeLight);
    }
    for (const x of [-0.7, 0, 0.7]) {
      addMedallion(mesh, x, 4.25, 3.05, 0.38, 0.22, bronzeLight, 0.2, 7);
    }
    for (let i = -3; i <= 3; i++) {
      addMedallion(mesh, i * 0.62, 9.15 - (1 - (i / 3) ** 2) * 0.3, 2.65, 0.32, 0.3, bronzeLight, 0.3, 7);
    }
  }
  mesh
    .at(0, 0, monumentTurn)
    .lathe(
      0,
      9.5,
      0,
      [
        [2.35, 0],
        [2.45, 0.25],
        [2.4, 0.6],
        [2.05, 0.8],
      ],
      23,
      bronzeLight,
      {
        segments: 28,
      },
    )
    .lathe(
      0,
      10.25,
      0,
      [
        [1.93, 0],
        [1.9, 2],
        [1.86, 9],
        [1.76, 17],
        [1.6, 24.6],
      ],
      16,
      graniteRed,
      {
        segments: 36,
      },
    );
  mesh
    .lathe(
      0,
      34.8,
      0,
      [
        [1.62, 0],
        [1.75, 0.15],
        [1.75, 0.35],
        [1.66, 0.4],
        [1.72, 0.6],
        [2.15, 0.95],
      ],
      23,
      bronzeDark,
      {
        segments: 28,
      },
    )
    .box(0, 35.75, 0, 4.7, 0.35, 4.7, 23, bronzeDark)
    .box(0, 36.1, 0, 5.3, 0.55, 5.3, 23, bronzeLight)
    .box(0, 36.65, 0, 4.3, 0.25, 4.3, 23, bronzeDark)
    .lathe(
      0,
      36.9,
      0,
      [
        [1.7, 0],
        [1.7, 0.25],
        [1.5, 0.35],
        [1.5, 1.9],
        [1.72, 2.05],
        [1.72, 2.3],
        [1.5, 2.5],
        [1.15, 3.1],
        [0.5, 3.45],
      ],
      23,
      bronzeDark,
      {
        segments: 24,
      },
    );
  const angelBaseY = 40.2;
  mesh
    .hero(0, angelBaseY, 0, 2.42, Math.PI / 2, 23, [80, 82, 66], {
      robe: 1,
      wing: 1,
      arm: 'up',
      arm2: 1,
      isLowDetail: 0,
    })
    .box(0.62, angelBaseY - 0.85, 1.42, 0.19, 6.6, 0.19, 23, reliefShadow)
    .box(0.62, angelBaseY + 4.46, 1.42, 2.2, 0.19, 0.19, 23, reliefShadow)
    .tube(
      [
        [-0.5, angelBaseY - 0.5, 0.9, 0.05],
        [-0.1, angelBaseY - 0.1, 1.15, 0.09],
        [0.4, angelBaseY - 0.25, 1.3, 0.09],
        [0.9, angelBaseY - 0.2, 1.1, 0.07],
        [1.1, angelBaseY + 0.1, 0.8, 0.03],
      ],
      23,
      reliefShadow,
      {
        segments: 6,
      },
    );
  const railingGreen = [44, 54, 48];
  const candelabrumGreen = [96, 78, 54];
  const fenceRadius = 8.4;
  const cornerOffset = 11.2;
  for (let i = 0; i < 4; i++) {
    mesh.at(0, 0, monumentTurn + i * 90);
    addRailingPanel(mesh, -fenceRadius, fenceRadius, 0.1, fenceRadius, 1.55, railingGreen);
    for (let i = 0; i < 8; i++) {
      const x = ((i - 4) * fenceRadius) / 4;
      mesh.lathe(
        x,
        0.05,
        fenceRadius,
        [
          [0.17, 0],
          [0.14, 0.8],
          [0.17, 0.85],
          [0.12, 1.65],
          [0.16, 1.7],
          [0.16, 1.8],
          [0.02, 2],
        ],
        23,
        railingGreen,
        {
          segments: 7,
        },
      );
    }
    mesh
      .box(cornerOffset, 0.05, cornerOffset, 2.3, 0.35, 2.3, 2, [150, 104, 92])
      .box(cornerOffset, 0.4, cornerOffset, 1.5, 0.9, 1.5, 23, candelabrumGreen)
      .round(cornerOffset, cornerOffset, 1.1);
    mesh.at(0, 0, monumentTurn + i * 90);
    addLampCandelabrum(
      mesh,
      cornerOffset,
      cornerOffset,
      8.1,
      [
        [6.9, 1.15, 4, 0.785],
        [4.9, 0.8, 4, 0],
      ],
      candelabrumGreen,
      1.15,
    );
  }
  mesh.at(0, 0, monumentTurn).solid(0, 0, 16.9, 16.9);
  return mesh;
}
