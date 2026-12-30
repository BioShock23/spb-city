import { lampGold } from './colors.ts';
import type { MeshBuilder } from '../../../../shared/geometry/mesh-builder.ts';

/** монумент на площади Победы */
export function addVictorySquare(mesh: MeshBuilder) {
  const monumentGranite = [160, 146, 138];
  const monumentGraniteDark = [104, 96, 92];
  const figureBronze = [74, 80, 70];
  const FULL_TURN = Math.PI * 2;
  mesh.at(341, -10698, 0);
  mesh.box(0, 0, 17, 42, 0.26, 74, 15, [168, 164, 158]).lathe(
    0,
    0,
    -47,
    [
      [19.4, 0.27],
      [0.01, 0.28],
    ],
    15,
    [140, 134, 130],
    {
      segments: 48,
    },
  );
  for (let i = 0; i < 3; i++) {
    mesh.box(0, 0.14 + i * 0.2, 0, 13 - i * 1.6, 0.2, 11 - i * 1.6, 16, monumentGranite);
  }
  mesh
    .beam(0, 0.7, 0, 0, 48, 0, 2.5, 1.75, 2.15, 1.45, 16, monumentGranite)
    .box(0, 24, 0, 5.1, 0.5, 3.7, 16, monumentGraniteDark)
    .solid(0, 0, 6, 5);
  mesh
    .box(0, 0.7, 4.6, 6.4, 2, 3.4, 16, monumentGraniteDark)
    .hero(-1.1, 2.7, 4.7, 2.75, Math.PI / 2, 23, figureBronze, {
      arm2: 'up',
    })
    .hero(1.3, 2.7, 4.7, 2.75, Math.PI / 2, 23, figureBronze, {});
  const ringStart = Math.PI / 2 + 0.46;
  const ringArc = FULL_TURN - 0.92;
  mesh.lathe(
    0,
    0,
    -47,
    [
      [19.6, 0],
      [19.6, 3.6],
      [18.9, 3.9],
      [18.9, 5.4],
      [23, 5.4],
      [23, 0],
    ],
    16,
    monumentGranite,
    {
      segments: 60,
      startAngle: ringStart,
      arc: ringArc,
      hard: 1,
    },
  );
  mesh.lathe(
    0,
    0,
    -47,
    [
      [18.84, 4.2],
      [18.84, 5.1],
    ],
    11,
    lampGold,
    {
      segments: 60,
      startAngle: ringStart,
      arc: ringArc,
    },
  );
  for (const side of [1, -1]) {
    const angle = Math.PI / 2 + side * 0.46;
    const cosA = Math.cos(angle);
    const sinA = Math.sin(angle);
    mesh.beam(cosA * 21, 0, -47 + sinA * 21, cosA * 21, 5.6, -47 + sinA * 21, 1.9, 1.4, 1.9, 1.4, 16, monumentGranite);
  }
  for (let i = 0; i < 10; i++) {
    const angle = ringStart + ((i + 0.5) * ringArc) / 10;
    const dx = Math.cos(angle) * 18.6;
    const dz = Math.sin(angle) * 18.6;
    mesh
      .lathe(
        dx,
        2.4,
        -47 + dz,
        [
          [0.1, 0],
          [0.3, 0.5],
          [0.34, 0.6],
        ],
        23,
        figureBronze,
        {
          segments: 8,
        },
      )
      .lathe(
        dx,
        3,
        -47 + dz,
        [
          [0.26, 0],
          [0.3, 0.3],
          [0.01, 1],
        ],
        19,
        [255, 150, 60],
        {
          segments: 7,
        },
      );
  }
  mesh.box(0, 0.1, -47, 5, 0.9, 4, 16, monumentGraniteDark);
  for (const [figureX, figureZ, figureHeight, figureTurn] of [
    [-1.1, -0.4, 1.7, 1.2],
    [0.9, -0.6, 1.75, 1.9],
    [0, 0.9, 1.5, 1.5],
    [1.6, 0.8, 1.3, 2.4],
  ]) {
    mesh.hero(figureX, 1, -47 + figureZ, figureHeight, figureTurn, 23, figureBronze, {});
  }
  let groupIndex = 0;
  for (const side of [1, -1]) {
    for (let i = 0; i < 4; i++) {
      const z = 12 + i * 10.5;
      const figureCount = groupIndex < 2 || groupIndex > 5 ? 4 : 3;
      mesh
        .box(side * 15.5, 0.14, z, 3, 1.5, figureCount * 1.9 + 0.8, 16, monumentGraniteDark)
        .solid(side * 15.5, z, 3, figureCount * 1.9 + 0.8);
      for (let j = 0; j < figureCount && groupIndex * 0 + j < figureCount; j++) {
        mesh.hero(
          side * 15.5,
          1.64,
          z + (j - (figureCount - 1) / 2) * 1.9,
          1.95,
          side > 0 ? Math.PI : 0,
          23,
          figureBronze,
          j % 3 == 1
            ? {
                arm2: 'up',
              }
            : {},
        );
      }
      groupIndex++;
    }
  }
  for (let i = 0; i < 28; i++) {
    const angle = ringStart + ((i + 0.5) * ringArc) / 28;
    mesh.solid(Math.cos(angle) * 21, -47 + Math.sin(angle) * 21, 3.6, 3.6);
  }
}
