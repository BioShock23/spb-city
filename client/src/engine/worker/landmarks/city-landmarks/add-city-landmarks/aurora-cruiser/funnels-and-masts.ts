import { fittingsDark, portholeColor, shipGrey } from './kit.ts';
import type { MeshBuilder } from '../../../../../shared/geometry/mesh-builder.ts';

/** три трубы */
export const addFunnels = (mesh: MeshBuilder) => {
  for (const funnelX of [23.5, 11.8, 0.2]) {
    mesh
      .lathe(
        funnelX,
        8,
        0,
        [
          [2, 0],
          [2, 1.4],
          [1.62, 1.8],
          [1.62, 14.6],
          [1.72, 14.8],
          [1.72, 15],
        ],
        40,
        shipGrey,
        {
          segments: 22,
        },
      )
      .lathe(
        funnelX,
        22.8,
        0,
        [
          [1.66, 0],
          [1.66, 2],
          [1.86, 2.1],
          [1.86, 2.4],
          [1.45, 2.4],
          [1.4, 0.4],
          [0.01, 0.4],
        ],
        40,
        portholeColor,
        {
          segments: 22,
        },
      )
      .bar(funnelX + 1.85, 8, 0, funnelX + 1.85, 24.8, 0, 0.12, 23, shipGrey)
      .lathe(
        funnelX,
        17.4,
        0,
        [
          [1.7, 0],
          [1.7, 0.15],
        ],
        23,
        fittingsDark,
        {
          segments: 22,
        },
      );
  }
};

/** две мачты с площадками, реями и вантами */
export const addMasts = (mesh: MeshBuilder) => {
  for (const [mastX, mastHeight, platforms] of [
    [
      28.8,
      40,
      [
        [24.6, 1.2],
        [35.8, 1],
      ],
    ],
    [
      -27.6,
      40,
      [
        [19.8, 1.2],
        [33.8, 1],
      ],
    ],
  ] satisfies [mastX: number, mastHeight: number, platforms: number[][]][]) {
    mesh.lathe(
      mastX,
      7,
      0,
      [
        [0.5, 0],
        [0.42, 18],
        [0.26, 22],
        [0.12, mastHeight - 7],
      ],
      23,
      shipGrey,
      {
        segments: 10,
      },
    );
    for (const [platformY, platformRadius] of platforms) {
      mesh.lathe(
        mastX,
        platformY,
        0,
        [
          [0.3, 0],
          [platformRadius, 0.3],
          [platformRadius, 1.3],
          [platformRadius - 0.06, 1.3],
          [platformRadius - 0.06, 0.4],
        ],
        40,
        shipGrey,
        {
          segments: 14,
        },
      );
    }
    for (const [yardY, yardHalf] of [
      [22.5, 7.5],
      [31, 5.5],
    ]) {
      mesh.bar(mastX + 0.2, yardY, -yardHalf, mastX + 0.2, yardY, yardHalf, 0.11, 23, shipGrey);
    }
    for (const side of [1, -1]) {
      for (const shroudX of [-2.4, -1, 0.6]) {
        mesh.bar(mastX + shroudX, 7, side * 6.6, mastX, 29, 0, 0.03, 23, fittingsDark);
      }
      mesh.bar(mastX + 0.2, 31, side * 5.4, mastX + (mastX > 0 ? -1 : 1) * 1, 8, side * 6.4, 0.02, 23, fittingsDark);
    }
  }
};

/** тросы между мачтами и флагштоки */
export const addRigging = (mesh: MeshBuilder) => {
  mesh
    .bar(28.8, 39, 0, -27.6, 39, 0, 0.025, 23, fittingsDark)
    .bar(28.8, 36, 0, 60, 9.6, 0, 0.035, 23, fittingsDark)
    .bar(-27.6, 36, 0, -60, 6, 0, 0.035, 23, fittingsDark)
    .bar(28.8, 28, 0, 46, 9.4, 0, 0.03, 23, fittingsDark);
  mesh.bar(60.7, 9.4, 0, 61.2, 17, 0, 0.07, 23, shipGrey).bar(-60.6, 5.5, 0, -61.6, 13.6, 0, 0.07, 23, shipGrey);
};
