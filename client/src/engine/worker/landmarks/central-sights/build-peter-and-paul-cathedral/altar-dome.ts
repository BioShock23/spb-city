import { gildedColor, shopGlass } from '../kit.ts';
import { roofColor, white, yellow } from './kit.ts';
import type { MeshBuilder } from '../../../../shared/geometry/mesh-builder.ts';

/** барабан и купол над алтарём */
export const addAltarDome = (builder: MeshBuilder) => {
  builder.lathe(
    18,
    19,
    0,
    [
      [5.2, 0],
      [5.2, 9.5],
      [6, 10],
      [5.8, 10.8],
    ],
    15,
    yellow,
    {
      segments: 16,
    },
  );
  for (let i = 0; i < 8; i++) {
    const angle = i * 0.7854;
    builder
      .lathe(
        18,
        21.6,
        0,
        [
          [5.26, 0],
          [5.26, 5.4],
        ],
        18,
        shopGlass,
        {
          segments: 1,
          startAngle: angle - 0.15,
          arc: 0.3,
        },
      )
      .box(18 + Math.cos(angle + 0.39) * 5.2, 20, Math.sin(angle + 0.39) * 5.2, 0.8, 8.6, 0.8, 15, white);
  }
  builder
    .lathe(
      18,
      29.8,
      0,
      [
        [5.5, 0],
        [5.3, 2],
        [4.4, 4.2],
        [2.6, 6],
        [1.6, 6.6],
      ],
      3,
      roofColor,
      {
        segments: 16,
      },
    )
    .lathe(
      18,
      36.2,
      0,
      [
        [1.5, 0],
        [1.5, 2.4],
        [1.9, 2.7],
      ],
      15,
      yellow,
      {
        segments: 8,
      },
    )
    .onion(18, 38.8, 0, 1.7, 4, 11, gildedColor);
};
