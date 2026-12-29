import { lampGold } from './colors.js';

/** крейсер «Аврора» */
export function addAuroraCruiser(mesh) {
  mesh.at(1227.3, 1823.5, -66);
  const hullDark = [112, 122, 128];
  const shipGrey = [176, 179, 172];
  const fittingsDark = [58, 58, 66];
  const portholeColor = [34, 34, 38];
  const halfBeam = (along) => 7.4 * (1 - Math.pow(Math.abs(along) / 61.5, along > 0 ? 4.4 : 5));
  const buildHullSection = (from, to, deckHeight, steps) => {
    const stations = [];
    for (let i = 0; i <= steps; i++) {
      const along = from + ((to - from) * i) / steps;
      const width = Math.max(0.12, halfBeam(along));
      stations.push([
        along,
        width,
        along > 40 ? width + (along - 40) * 0.03 : width * 0.97,
        deckHeight + (along > 30 ? (along - 30) * 0.02 : 0),
      ]);
    }
    return stations;
  };
  mesh
    .hull(buildHullSection(-61, -21, 5.5, 14), -2.1, hullDark)
    .hull(buildHullSection(-21, 34, 7, 10), -2.1, hullDark)
    .hull(buildHullSection(34, 61.2, 9, 14), -2.1, hullDark)
    .tube(
      [
        [52, -3.6, 0, 1.2, 0.5],
        [62.6, -3.4, 0, 0.7, 0.3],
        [64.4, -3.2, 0, 0.2, 0.12],
      ],
      40,
      [60, 84, 76],
      {
        segments: 8,
      },
    );
  for (const side of [1, -1]) {
    for (let i = 0; i < 42; i++) {
      const along = -52 + i * 2.6;
      const z = side * (halfBeam(along) * 0.99 + 0.02);
      mesh.bar(along, 1.4, z, along, 1.4, z + side * 0.06, 0.24, 18, portholeColor, 0.02);
      if (along > -20 && i % 2) {
        mesh.bar(
          along,
          4.3,
          side * (halfBeam(along) * 0.975 + 0.03),
          along,
          4.3,
          side * (halfBeam(along) * 0.975 + 0.09),
          0.24,
          18,
          portholeColor,
          0.02,
        );
      }
    }
    mesh
      .rail(
        [
          [-60, 1.6],
          [-54, 3.4],
          [-48, 5],
          [-40, 6.2],
          [-30, 6.8],
          [-21, 6.9],
        ].map(([x, z]) => [x, side * z]),
        5.5,
      )
      .rail(
        [
          [-21, 6.9],
          [0, 7.1],
          [20, 7],
          [34, 6.4],
        ].map(([x, z]) => [x, side * z]),
        7,
      )
      .rail(
        [
          [34, 6.4],
          [42, 5.8],
          [50, 4.7],
          [56, 2.8],
          [60.5, 0.5],
        ].map(([x, z]) => [x, side * z]),
        9.3,
      );
    for (const gunX of [-9.6, 4.4, -17, 11.7]) {
      mesh
        .box(gunX, 7, side * 6.2, 1.5, 1.7, 1.3, 40, shipGrey)
        .bar(gunX, 8.2, side * 6.6, gunX + 0.6, 8.5, side * 9.6, 0.13, 23, fittingsDark, 0.09);
    }
    for (const boatX of [-14, -3, 7.5, 17]) {
      mesh.tube(
        [
          [boatX - 3.6, 10.6, side * 5.2, 0.12, 0.12],
          [boatX - 2.4, 10.45, side * 5.2, 0.6, 0.7],
          [boatX, 10.4, side * 5.2, 0.72, 0.9],
          [boatX + 2.4, 10.45, side * 5.2, 0.6, 0.7],
          [boatX + 3.6, 10.7, side * 5.2, 0.12, 0.12],
        ],
        40,
        [226, 226, 218],
        {
          segments: 8,
        },
      );
      for (const davitX of [-2.2, 2.2]) {
        mesh
          .bar(boatX + davitX, 7, side * 4.6, boatX + davitX, 11.8, side * 4.9, 0.09, 23, shipGrey)
          .bar(boatX + davitX, 11.8, side * 4.9, boatX + davitX, 12, side * 5.6, 0.07, 23, shipGrey);
      }
    }
    for (const ventX of [25, -23.5, -18, 1.2]) {
      mesh
        .lathe(
          ventX,
          7,
          side * 3.6,
          [
            [0.45, 0],
            [0.45, 2.6],
          ],
          40,
          shipGrey,
          {
            segments: 10,
          },
        )
        .ball(ventX + 0.25, 9.8, side * 3.6, 0.6, 0.62, 0.6, 40, shipGrey, 10)
        .bar(ventX + 0.55, 9.85, side * 3.6, ventX + 0.95, 9.95, side * 3.6, 0.5, 18, [120, 40, 34], 0.56);
    }
    mesh
      .lathe(
        54,
        9.4,
        side * 1.2,
        [
          [0.4, 0],
          [0.3, 0.4],
          [0.4, 0.8],
        ],
        23,
        fittingsDark,
        {
          segments: 8,
        },
      )
      .bar(57, 7.4, side * 2.55, 56.8, 4.9, side * 2.75, 0.15, 23, fittingsDark)
      .tube(
        [
          [55.8, 5.7, side * 3.1, 0.05],
          [56, 5, side * 3.1, 0.17],
          [56.8, 4.6, side * 2.85, 0.2],
          [57.6, 5, side * 2.6, 0.17],
          [57.8, 5.7, side * 2.55, 0.05],
        ],
        23,
        fittingsDark,
        {
          segments: 7,
          sub: 2,
        },
      )
      .bar(56.3, 7, side * 2.95, 57.7, 7, side * 2.5, 0.1, 23, fittingsDark);
  }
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
  mesh
    .box(31.2, 7, 0, 7.6, 5, 8, 40, shipGrey)
    .box(31.2, 12, 0, 5.6, 2.6, 6.4, 40, shipGrey)
    .box(31.6, 14.6, 0, 7, 0.25, 12.4, 40, shipGrey)
    .box(31.2, 12, 0, 7.6, 0.2, 13, 40, shipGrey);
  for (const side of [1, -1]) {
    for (let i = 0; i < 5; i++) {
      mesh.box(34.02, 12.9, -2.4 + i * 1.2, 0.06, 1, 0.9, 18, portholeColor);
    }
    for (let i = 0; i < 4; i++) {
      mesh.box(29.1 + i * 1.3, 12.9, side * 3.22, 0.95, 1, 0.06, 18, portholeColor);
    }
    mesh
      .rail(
        [
          [27.8, side * 6.3],
          [34.8, side * 6.1],
        ],
        12.2,
      )
      .rail(
        [
          [28.2, side * 6],
          [35, side * 6],
        ],
        14.85,
      );
  }
  mesh
    .rail(
      [
        [35, 6],
        [35, -6],
      ],
      14.85,
    )
    .rail(
      [
        [34.8, 6.1],
        [34.8, -6.1],
      ],
      12.2,
    );
  mesh
    .box(2, 7, 0, 44, 2.2, 7.6, 40, shipGrey)
    .box(-27.5, 5.5, 0, 9, 3.6, 7, 40, shipGrey)
    .box(-28, 9.1, 0, 6, 0.2, 10, 40, shipGrey)
    .rail(
      [
        [-25, 5],
        [-31, 5],
        [-31, -5],
        [-25, -5],
      ],
      9.3,
    );
  for (const side of [1, -1]) {
    for (let i = 0; i < 12; i++) {
      mesh.bar(-17 + i * 3.4, 8.3, side * 3.8, -17 + i * 3.4, 8.3, side * 3.86, 0.22, 18, portholeColor, 0.02);
    }
  }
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
  ]) {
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
  mesh
    .bar(28.8, 39, 0, -27.6, 39, 0, 0.025, 23, fittingsDark)
    .bar(28.8, 36, 0, 60, 9.6, 0, 0.035, 23, fittingsDark)
    .bar(-27.6, 36, 0, -60, 6, 0, 0.035, 23, fittingsDark)
    .bar(28.8, 28, 0, 46, 9.4, 0, 0.03, 23, fittingsDark);
  mesh.bar(60.7, 9.4, 0, 61.2, 17, 0, 0.07, 23, shipGrey).bar(-60.6, 5.5, 0, -61.6, 13.6, 0, 0.07, 23, shipGrey);
  mesh.ball(60.9, 7.4, 0, 0.5, 0.9, 0.45, 11, lampGold).solid(0, 0, 122, 13);
}
