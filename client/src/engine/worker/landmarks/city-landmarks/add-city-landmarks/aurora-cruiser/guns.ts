import { fittingsDark, shipGrey } from './kit.ts';
import type { MeshBuilder } from '../../../../../shared/geometry/mesh-builder.ts';

/** орудия вдоль борта */
export const addSideGuns = (mesh: MeshBuilder, side: number) => {
  for (const gunX of [-9.6, 4.4, -17, 11.7]) {
    mesh
      .box(gunX, 7, side * 6.2, 1.5, 1.7, 1.3, 40, shipGrey)
      .bar(gunX, 8.2, side * 6.6, gunX + 0.6, 8.5, side * 9.6, 0.13, 23, fittingsDark, 0.09);
  }
};

/** носовое орудие и четыре кормовых */
export const addDeckGuns = (mesh: MeshBuilder) => {
  mesh
    .lathe(
      48.5,
      9.4,
      0,
      [
        [1.5, 0],
        [1.5, 0.4],
      ],
      23,
      fittingsDark,
      {
        segments: 16,
      },
    )
    .box(48.2, 9.8, 0, 2.2, 1.9, 2.6, 40, shipGrey)
    .bar(49.2, 10.9, 0, 55.4, 11.7, 0, 0.2, 23, fittingsDark, 0.12);
  for (const anchorX of [-45.3, -36.8]) {
    for (const anchorZ of [1.9, -1.9]) {
      mesh
        .lathe(
          anchorX,
          5.5,
          anchorZ,
          [
            [1, 0],
            [1, 0.4],
          ],
          23,
          fittingsDark,
          {
            segments: 12,
          },
        )
        .box(anchorX, 5.9, anchorZ, 1.8, 1.7, 1.8, 40, shipGrey)
        .bar(anchorX - 0.8, 6.9, anchorZ, anchorX - 5, 7.4, anchorZ * 1.25, 0.15, 23, fittingsDark, 0.1);
    }
  }
};
