import type { MeshBuilder } from '../../../shared/geometry/mesh-builder.ts';
const mastWhite = [234, 236, 238];

/** четыре гранитные башни с мачтами */
export const addMastTowers = (mesh: MeshBuilder) => {
  for (const [mastX, mastY] of [
    [336.5, 4423],
    [306, 4392.5],
    [334.5, 4369],
    [365.5, 4399.5],
  ]) {
    mesh.at(mastX, mastY, 45.8);
    mesh
      .lathe(
        0,
        -4,
        0,
        [
          [3.4, 0],
          [3.1, 11.4],
          [3.4, 11.5],
          [3.4, 12],
        ],
        2,
        [184, 150, 134],
        {
          segments: 16,
        },
      )
      .lathe(
        0,
        -4,
        0,
        [
          [0.05, 12],
          [3.4, 12],
        ].reverse(),
        2,
        [184, 150, 134],
        {
          segments: 16,
        },
      )
      .lathe(
        0,
        8,
        0,
        [
          [0.5, 0],
          [0.5, 1],
          [0.3, 1.2],
          [0.22, 13.6],
          [0.03, 15],
        ],
        17,
        mastWhite,
        {
          segments: 8,
        },
      );
    for (const crossY of [17.4, 20]) {
      mesh
        .box(0, crossY, 0, crossY < 19 ? 3.6 : 2.4, 0.22, 0.22, 17, mastWhite)
        .box(0, crossY, 0, 0.22, 0.22, crossY < 19 ? 3.6 : 2.4, 17, mastWhite);
    }
  }
};
