import { pedestalGranite } from '../kit.ts';
import { lampGold } from './colors.ts';
import type { MeshBuilder } from '../../../../shared/geometry/mesh-builder.ts';

/** ограда Летнего сада со стороны Невы */
export function addSummerGardenFence(mesh: MeshBuilder) {
  const DEGREE = Math.PI / 180;
  const grilleLength = 228 / Math.cos(23.9 * DEGREE);
  mesh.at(907, 870, 23.9);
  const columnCount = 36;
  const grilleZ = 13;
  const columnGranite = [196, 176, 168];
  for (let i = 0; i < columnCount; i++) {
    const x = 12 + (i * (grilleLength - 26)) / (columnCount - 1);
    mesh.box(x, 0, grilleZ, 1.25, 0.7, 1.25, 2, pedestalGranite).lathe(
      x,
      0.7,
      grilleZ,
      [
        [0.5, 0],
        [0.46, 0.6],
        [0.4, 4.6],
        [0.52, 4.8],
        [0.52, 5.1],
      ],
      16,
      columnGranite,
      {
        segments: 14,
      },
    );
    mesh.lathe(
      x,
      5.8,
      grilleZ,
      i % 2
        ? [
            [0.2, 0],
            [0.34, 0.4],
            [0.42, 0.9],
            [0.2, 1.2],
            [0.3, 1.35],
            [0.05, 1.7],
          ]
        : [
            [0.2, 0],
            [0.46, 0.3],
            [0.5, 0.55],
            [0.1, 0.8],
            [0.05, 1],
          ],
      16,
      columnGranite,
      {
        segments: 14,
      },
    );
    mesh.solid(x, grilleZ, 1.2, 1.2);
    if (i == columnCount - 1 || i == 17) {
      continue;
    }
    const spanWidth = (grilleLength - 26) / (columnCount - 1) - 1.2;
    const spanCenter = x + (grilleLength - 26) / (columnCount - 1) / 2;
    mesh
      .box(spanCenter, 0, grilleZ, spanWidth, 0.6, 0.5, 2, pedestalGranite)
      .box(spanCenter, 0.75, grilleZ, spanWidth, 0.07, 0.07, 23, [38, 40, 42])
      .box(spanCenter, 3.7, grilleZ, spanWidth, 0.07, 0.07, 23, [38, 40, 42])
      .solid(spanCenter, grilleZ, spanWidth + 0.4, 0.4);
    for (let i = 0; i < 16; i++) {
      const x = spanCenter - spanWidth / 2 + ((i + 0.5) * spanWidth) / 16;
      mesh.box(x, 0.6, grilleZ, 0.045, 3.6, 0.045, 23, [38, 40, 42]).box(x, 4.15, grilleZ, 0.1, 0.34, 0.1, 11, lampGold);
      if (i % 2) {
        mesh
          .box(x, 3.82, grilleZ, 0.42, 0.16, 0.06, 11, lampGold)
          .lathe(
            x,
            2.2,
            grilleZ + 0.05,
            [
              [0.01, 0.02],
              [0.01, 0],
            ],
            23,
            [38, 40, 42],
            {
              segments: 3,
            },
          )
          .box(x - 0.13, 1, grilleZ, 0.035, 2.5, 0.05, 23, [38, 40, 42])
          .box(x + 0.13, 1, grilleZ, 0.035, 2.5, 0.05, 23, [38, 40, 42])
          .box(x, 2.15, grilleZ, 0.3, 0.3, 0.07, 11, lampGold)
          .box(x, 2.2, grilleZ, 0.2, 0.2, 0.1, 23, [38, 40, 42]);
      }
    }
  }
}
