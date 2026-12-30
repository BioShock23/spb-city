import { PI, tallMasts } from '../../shared/landmarks/southern-details.ts';
import type { MeshBuilder } from '../../shared/geometry/mesh-builder.ts';

const MASTS_DEGREES_PER_RADIAN = 180 / PI;

export function addTallMasts(mesh: MeshBuilder) {
  const concreteColor = [206, 202, 194];
  const whiteColor = [226, 229, 231];
  for (const [x, y] of tallMasts) {
    mesh
      .at(x, y)
      .lathe(
        0,
        -0.4,
        0,
        [
          [19.4, 0],
          [19.4, 0.9],
          [18.7, 0.9],
          [18.7, 5.2],
          [19.1, 5.3],
          [19.1, 5.9],
          [12, 6.1],
          [12, 7.2],
          [4, 7.4],
          [4, 8.6],
          [2.6, 9],
          [0.01, 9.05],
        ],
        2,
        concreteColor,
        {
          segments: 40,
          flat: 1,
        },
      )
      .lathe(
        0,
        8.4,
        0,
        [
          [2.3, 0],
          [2.3, 1.2],
          [1.75, 1.5],
          [1.5, 60],
          [1.1, 120],
          [0.72, 170],
          [0.72, 170.3],
          [0.95, 170.4],
          [0.95, 171],
          [0.2, 171.6],
          [0.01, 171.7],
        ],
        17,
        whiteColor,
        {
          segments: 12,
        },
      )
      .round(0, 0, 19.5);
  }
}
