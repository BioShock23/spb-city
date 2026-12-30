import { vectorLength } from '../../shared/math/vector-length.ts';
import { addColumnShaft, addRoofFigure } from '../../shared/landmarks/statues.ts';
import { addFlatPolygon, addMedallion, addWallSlab } from '../../shared/geometry/relief-primitives.ts';
import { addInscription } from '../../shared/geometry/lettering.ts';
import { SKEWED_AXIS_COS, SKEWED_AXIS_SIN } from '../../shared/landmarks/skewed-axis.ts';
import { addTrophyStatue } from './facade-kit.ts';
import { addWindow } from './facade-kit/kit.ts';
import type { MeshBuilder } from '../../shared/geometry/mesh-builder.ts';
import type { AddChariot } from './city-landmarks/add-city-landmarks/chariot.ts';
import type { Vec2 } from '../../shared/math/vec3.ts';

/** Нарвские ворота с надписями и колесницей */
export function buildNarvaGate(builder: MeshBuilder, addChariot: AddChariot, copperColor: number[], graniteColor: number[], goldColor: number[]) {
  const darkCopper = [112, 150, 132];
  const lightCopper = [150, 176, 160];
  const nicheColor = [58, 84, 72];
  builder.at(-2339.1, -4249.3, 24.9).arch(0, 0, 0, 19.6, 17.4, 8.4, 8.4, 14.2, 15, copperColor, {
    in: darkCopper,
  });
  for (const side of [1, -1]) {
    for (const side2 of [1, -1]) {
      for (const x of [5.6, 9.2]) {
        builder.box(side2 * x, 0, side * 4.9, 1.9, 2.5, 1.9, 2, graniteColor);
        addColumnShaft(builder, side2 * x, 2.5, side * 4.9, 0.66, 14.6, 15, lightCopper, {
          isFluted: 1,
          cap: 1.75,
        })
          .solid(side2 * x, side * 4.9, 1.9, 1.9)
          .hero(side2 * x, 19.7, side * 4.7, 1.55, (-side * Math.PI) / 2, 23, copperColor, {
            wing: 1,
            robe: 1,
            arm: 'up',
          });
      }
      builder
        .box(side2 * 7.4, 2.5, side * 4.4, 1.5, 0.8, 0.9, 2, graniteColor)
        .hero(side2 * 7.4, 3.3, side * 4.6, 1.6, (-side * Math.PI) / 2, 23, [80, 112, 98], {
          cloak: 1,
        });
    }
  }
  const battleNames = [
    ['БОРОДИНО', 'ТАРУТИНО', 'М ЯРОСЛАВЕЦ', 'КРАСНОЕ'],
    ['КУЛЬМ', 'ЛЕЙПЦИГ', 'Ф ШАМПЕНУАЗ', 'ПАРИЖ'],
  ];
  for (const side of [1, -1]) {
    builder
      .box(side * 9.85, 0, 0, 0.4, 2.5, 8.7, 2, graniteColor)
      .box(side * 9.9, 2.5, 0, 0.24, 2.7, 1.3, 15, [66, 92, 80])
      .box(side * 9.86, 6.6, 0, 0.2, 0.5, 8.6, 15, darkCopper)
      .box(side * 9.86, 16.2, 0, 0.3, 0.9, 8.8, 15, darkCopper);
    for (const [row, y] of [
      [0, 7.9],
      [1, 12],
    ]) {
      builder.box(side * 9.88, y, 0, 0.16, 3, 4.9, 15, lightCopper).box(side * 9.96, y + 0.25, 0, 0.1, 2.5, 4.4, 15, nicheColor);
      for (let line = 0; line < 2; line++) {
        addInscription(
          builder,
          battleNames[side > 0 ? 0 : 1][(1 - row) * 2 + line],
          [side * 10.03, y + 1.62 - line * 1.02, 0],
          [0, 0, -side],
          [side, 0, 0],
          Math.min(0.6, 4 / battleNames[side > 0 ? 0 : 1][(1 - row) * 2 + line].length / 0.8),
          11,
          goldColor,
        );
      }
    }
    for (const side2 of [1, -1]) {
      builder.box(side * 9.9, 2.5, side2 * 3.6, 0.3, 13.7, 1, 15, lightCopper);
    }
  }
  builder
    .box(0, 17.1, 0, 21.4, 2.2, 11.6, 15, copperColor)
    .box(0, 19.3, 0, 22.4, 0.5, 12.6, 15, darkCopper)
    .box(0, 19.8, 0, 14.6, 4.6, 8, 15, copperColor)
    .box(0, 24.4, 0, 15.6, 0.6, 9, 15, darkCopper);
  for (const turn of [0, 180]) {
    builder.at(-2339.1, -4249.3, 24.9 + turn);
    for (let i = 0; i < 30; i++) {
      addWallSlab(builder, (i - 14.5) * 0.72, 18.86, 0.36, 0.44, 5.7, 6.05, darkCopper);
    }
    addWallSlab(builder, 0, 17.75, 21.6, 0.16, 5.7, 5.92, darkCopper);
    for (const side of [-1, 1]) {
      addTrophyStatue(builder, side * 3.05, 14.15, 4.45, 1.05, side, 23, lightCopper);
    }
    addWallSlab(builder, 0, 20.5, 12.6, 3.3, 3.95, 4.08, lightCopper);
    addWallSlab(builder, 0, 20.72, 12.1, 2.86, 4, 4.12, nicheColor);
    ['ПОБЕДОНОСНОЙ РОССИЙСКОЙ', 'ИМПЕРАТОРСКОЙ ГВАРДИИ', 'ПРИЗНАТЕЛЬНОЕ ОТЕЧЕСТВО'].forEach((text, index) =>
      addInscription(builder, text, [0, 22.72 - index * 0.86, 4.16], [1, 0, 0], [0, 0, 1], 0.56, 11, goldColor),
    );
  }
  addChariot(-2339.1, -4249.3, 24.9 - 90, 2.4, 25, 6, 1.45, {
    bronzeColor: [74, 108, 94],
    driverOptions: {
      wing: 1,
    },
  });
}

/** памятник Екатерине II с девятью сидящими фигурами */
export function buildCatherineMonument(builder: MeshBuilder, bronzeColor: number[], goldColor: number[]) {
  const graniteColor = [122, 104, 100];
  const baseYaw = 76.6;
  builder
    .at(1175, -653, baseYaw)
    .lathe(
      0,
      0,
      0,
      [
        [6, 0],
        [6, 0.4],
        [5, 0.4],
        [5, 0.9],
        [4.1, 0.9],
        [4.1, 1.5],
        [3, 1.5],
      ],
      2,
      graniteColor,
      {
        segments: 32,
        hard: 1,
      },
    )
    .lathe(
      0,
      1.5,
      0,
      [
        [3.25, 0],
        [3.25, 0.35],
        [3, 0.5],
        [2.75, 0.75],
        [2.62, 1.1],
        [2.55, 2.5],
        [2.68, 2.75],
        [2.95, 2.95],
        [2.95, 3.25],
        [2.7, 3.4],
        [1.7, 3.4],
      ],
      16,
      graniteColor,
      {
        segments: 32,
      },
    )
    .lathe(
      0,
      4.9,
      0,
      [
        [1.75, 0],
        [1.5, 0.35],
        [1.38, 0.8],
        [1.3, 3],
        [1.42, 3.3],
        [1.75, 3.65],
        [1.8, 3.95],
        [1.62, 4.1],
        [1.62, 4.4],
        [0, 4.4],
      ],
      16,
      graniteColor,
      {
        segments: 28,
      },
    )
    .solid(0, 0, 8, 8);
  for (let i = 0; i < 9; i++) {
    const angle = ((i + 0.5) / 9) * Math.PI * 2;
    builder
      .box(Math.cos(angle) * 1.95, 4.9, Math.sin(angle) * 1.95, 0.9, 0.62, 0.9, 16, graniteColor)
      .hero(Math.cos(angle) * 2, 5.62, Math.sin(angle) * 2, 1.42, angle, 23, bronzeColor, {
        seat: 1,
        cloak: 1,
      });
  }
  builder.at(1175, -653, baseYaw + 90);
  const figureY = 9.3;
  addRoofFigure(builder, 0, figureY, 0, 2.55, 23, bronzeColor, 1, {});
  builder.tube(
    [
      [0, figureY + 3.35, -0.22, 0.52, 0.16],
      [0, figureY + 2.6, -0.42, 0.62, 0.2],
      [0, figureY + 1.4, -0.6, 0.82, 0.24],
      [0, figureY + 0.5, -0.78, 1, 0.3],
      [0, figureY + 0.05, -0.95, 1.05, 0.36],
    ],
    23,
    bronzeColor,
    {
      segments: 14,
      sub: 2,
    },
  );
  builder.lathe(
    0,
    figureY + 4.06,
    0.02,
    [
      [0.2, 0],
      [0.24, 0.08],
      [0.21, 0.2],
      [0.1, 0.3],
      [0.03, 0.4],
    ],
    11,
    goldColor,
    {
      segments: 10,
    },
  );
}

/** Московские триумфальные ворота: двенадцать колонн */
export function buildMoscowTriumphalGate(builder: MeshBuilder, graniteColor: number[], goldColor: number[]) {
  const darkIron = [52, 68, 60];
  const ironColor = [46, 60, 54];
  const lightIron = [66, 86, 76];
  const columnXs = [-15.6, -10, -4.7, 4.7, 10, 15.6];
  builder.at(202.3, -5308.8, 1.6);
  for (const x of columnXs) {
    for (const z of [-3.1, 3.1]) {
      builder
        .box(x, 0, z, 2.9, 0.9, 2.9, 2, graniteColor)
        .lathe(
          x,
          0.9,
          z,
          [
            [1.24, 0],
            [1.26, 0.16],
            [1.1, 0.3],
          ],
          23,
          darkIron,
          {
            segments: 20,
          },
        )
        .lathe(
          x,
          1.2,
          z,
          [
            [1.08, 0],
            [1.05, 3.4],
            [0.88, 11.4],
          ],
          39,
          lightIron,
          {
            segments: 20,
            uv: 'turn',
            uRepeats: 20,
            vRepeats: 11.4,
          },
        )
        .lathe(
          x,
          12.6,
          z,
          [
            [0.88, 0],
            [0.96, 0.06],
            [0.96, 0.16],
            [0.9, 0.22],
            [0.9, 0.5],
            [1.02, 0.56],
            [1.3, 1],
            [1.34, 1.2],
            [1.3, 1.3],
          ],
          23,
          lightIron,
          {
            segments: 20,
          },
        )
        .box(x, 13.9, z, 2.75, 0.6, 2.75, 23, darkIron)
        .box(x, 14.5, z, 2.7, 0.7, 2.7, 23, darkIron)
        .solid(x, z, 2.4, 2.4);
    }
  }
  builder
    .box(0, 15.2, 0, 36, 1.5, 9.6, 23, darkIron)
    .box(0, 16.7, 0, 35.4, 2.7, 9, 23, ironColor)
    .box(0, 19.4, 0, 38, 0.9, 11.6, 23, darkIron)
    .box(0, 20.3, 0, 35, 2.4, 8.6, 23, darkIron);
  for (const turn of [0, 180]) {
    builder.at(202.3, -5308.8, 1.6 + turn);
    addWallSlab(builder, 0, 16.45, 36.4, 0.22, 4.8, 4.98, lightIron);
    for (let i = 0; i < 44; i++) {
      addWallSlab(builder, (i - 21.5) * 0.84, 19.08, 0.42, 0.32, 4.5, 5.35, lightIron);
    }
    for (let i = 0; i < 15; i++) {
      const x = (i - 7) * 2.34;
      addRoofFigure(builder, x, 16.72, 4.62, 1.22, 23, lightIron, i & 1, {
        isLowDetail: 1,
        wing: 1,
      });
      if (i < 14) {
        addMedallion(builder, x + 1.17, 17.85, 4.5, 0.46, 0.62, darkIron, 0.2, 16);
        addMedallion(builder, x + 1.17, 17.9, 4.68, 0.2, 0.3, lightIron, 0.1, 8);
      }
    }
    addInscription(builder, 'ПОБЕДОНОСНЫМ РОССИЙСКИМ ВОЙСКАМ', [0, 20.95, 4.34], [1, 0, 0], [0, 0, 1], 1.05, 11, goldColor);
    for (const x of columnXs) {
      builder
        .box(x, 22.7, 3, 1.6, 0.6, 1.3, 23, darkIron)
        .tube(
          [
            [x, 23.3, 3, 0.34, 0.24],
            [x, 23.9, 3, 0.4, 0.28],
            [x, 24.7, 3, 0.58, 0.36],
            [x, 25.05, 3, 0.5, 0.3],
            [x, 25.2, 3, 0.2, 0.18],
          ],
          23,
          lightIron,
          {
            segments: 10,
            sub: 1,
          },
        )
        .ball(x, 25.55, 3, 0.32, 0.36, 0.34, 23, lightIron)
        .lathe(
          x,
          25.6,
          3,
          [
            [0.44, 0],
            [0.36, 0.1],
            [0.3, 0.3],
            [0.1, 0.46],
            [0.06, 0.8],
            [0.02, 1.1],
          ],
          23,
          darkIron,
          {
            segments: 10,
          },
        );
      for (const side of [-1, 1]) {
        for (const [dx, y] of [
          [1.5, 26.7],
          [2, 25.6],
        ]) {
          builder.bar(x + side * 0.2, 23.3, 2.8, x + side * dx, y, 2.8, 0.055, 23, darkIron);
        }
        builder.tube(
          [
            [x + side * 0.75, 24.5, 2.72, 0.3, 0.05],
            [x + side * 1.25, 25.3, 2.72, 0.45, 0.06],
            [x + side * 1.62, 26.2, 2.72, 0.3, 0.04],
          ],
          23,
          lightIron,
          {
            segments: 6,
            sub: 1,
          },
        );
        addMedallion(builder, x + side * 0.62, 23.85, 3.2, 0.42, 0.5, lightIron, 0.16, 12);
      }
    }
  }
}

export const BANK_ORIGIN = [632.7, -912.6];

export const bankToWorld = (along: number, across: number): Vec2 => [
  BANK_ORIGIN[0] + along * SKEWED_AXIS_COS + across * SKEWED_AXIS_SIN,
  BANK_ORIGIN[1] + along * SKEWED_AXIS_SIN - across * SKEWED_AXIS_COS,
];

export const bankYellow = [236, 196, 108];

export const bankOchre = [214, 172, 90];

export const bankWhite = [238, 235, 226];

export const bankPlinth = [146, 142, 136];

export const bankGranite = [126, 90, 82];

export const wroughtIron = [30, 34, 34];

export const bankRoof = [112, 118, 116];

export const oakBrown = [124, 70, 36];

export const emblemGold = [206, 150, 52];

export const letteringBronze = [120, 82, 34];

export const RAILING_OUTER_ARC: Vec2[] = [
  [93, -64.1],
  [89, -84.2],
  [83.6, -99.8],
  [73.5, -116],
  [62.9, -127.9],
  [51.9, -136.6],
  [40.7, -142.9],
  [28, -148],
  [15, -150.9],
  [1, -152],
  [-14.2, -150.7],
  [-27, -147.4],
  [-39.7, -142.4],
  [-51.8, -135.8],
  [-62.6, -126.7],
  [-71, -117.8],
  [-77.3, -107.9],
  [-83.2, -96.9],
  [-87.2, -85.9],
  [-90, -72.8],
  [-90.9, -59.7],
];

export const RAILING_INNER_ARC: Vec2[] = [
  [-58.1, -70.8],
  [-56.5, -78.3],
  [-54.4, -85.4],
  [-48.8, -94.5],
  [-42.2, -102.3],
  [-33.8, -109.4],
  [-24.9, -114.9],
  [-14.3, -119.4],
  [-2.1, -121.1],
  [13.6, -119],
  [29.4, -113.2],
  [42.6, -103.1],
  [51.3, -92.6],
  [57.3, -81.7],
  [60.9, -71.4],
  [62.4, -61.1],
];

export const addFlatStrip = (builder: MeshBuilder, from: number[], to: number[], stripWidth: number, material = 23, color = wroughtIron) => {
  const dx = to[0] - from[0];
  const dy = to[1] - from[1];
  const edgeLength = vectorLength(dx, dy) || 1;
  const normalX = ((-dy / edgeLength) * stripWidth) / 2;
  const normalY = ((dx / edgeLength) * stripWidth) / 2;
  const fromZ = from[2];
  const toZ = to[2] ?? fromZ;
  builder.plate(
    [
      [from[0] - normalX, from[1] - normalY, fromZ],
      [to[0] - normalX, to[1] - normalY, toZ],
      [to[0] + normalX, to[1] + normalY, toZ],
      [from[0] + normalX, from[1] + normalY, fromZ],
    ],
    material,
    color,
  );
};

const addIronBar = (builder: MeshBuilder, x: number, y: number, barHeight: number, z: number, barWidth = 0.035) => {
  builder
    .plate(
      [
        [x - barWidth / 2, y, z],
        [x + barWidth / 2, y, z],
        [x + barWidth / 2, y + barHeight, z],
        [x - barWidth / 2, y + barHeight, z],
      ],
      23,
      wroughtIron,
    )
    .plate(
      [
        [x, y, z - barWidth / 2],
        [x, y, z + barWidth / 2],
        [x, y + barHeight, z + barWidth / 2],
        [x, y + barHeight, z - barWidth / 2],
      ],
      23,
      wroughtIron,
    );
};

export const addIronArc = (builder: MeshBuilder, x: number, y: number, z: number, radius: number, fromAngle: number, toAngle: number, segments: number, stripWidth: number) => {
  for (let i = 0; i < segments; i++) {
    const start = fromAngle + ((toAngle - fromAngle) * i) / segments;
    const end = fromAngle + ((toAngle - fromAngle) * (i + 1)) / segments;
    addFlatStrip(
      builder,
      [x + Math.cos(start) * radius, y + Math.sin(start) * radius, z],
      [x + Math.cos(end) * radius, y + Math.sin(end) * radius],
      stripWidth,
    );
  }
};

export const addIronRailing = (builder: MeshBuilder, fromX: number, toX: number, y: number, railHeight: number, z: number, spacing = 0.24) => {
  const count = Math.max(1, Math.round((toX - fromX) / spacing));
  for (let i = 0; i < count; i++) {
    const x = fromX + ((i + 0.5) * (toX - fromX)) / count;
    addIronBar(builder, x, y, railHeight, z);
    builder.plate(
      [
        [x - 0.055, y + railHeight, z],
        [x, y + railHeight - 0.06, z],
        [x + 0.055, y + railHeight, z],
        [x, y + railHeight + 0.17, z],
      ],
      23,
      wroughtIron,
    );
  }
  for (const railY of [0.12, railHeight * 0.36, railHeight * 0.86]) {
    builder.box((fromX + toX) / 2, y + railY, z, toX - fromX, 0.05, 0.05, 23, wroughtIron);
  }
};

export const addGriffinEmblem = (builder: MeshBuilder, x: number, y: number, z: number, scale: number, color: number[]) => {
  for (const outline of [
    [
      [-0.3, 0],
      [0.35, 0],
      [0.3, 0.35],
      [0.15, 0.7],
      [-0.05, 0.65],
      [-0.25, 0.35],
    ],
    [
      [0.1, 0.65],
      [0.42, 0.72],
      [0.4, 0.86],
      [0.2, 1],
      [0.05, 0.85],
    ],
    [
      [-0.02, 0.4],
      [0.05, 0.6],
      [-0.25, 1.15],
      [-0.45, 1.1],
      [-0.3, 0.6],
    ],
  ]) {
    addFlatPolygon(
      builder,
      outline.map(([px, py]) => [x + px * scale, y + py * scale]),
      z,
      color,
      11,
    );
  }
};

export const addDentils = (builder: MeshBuilder, fromX: number, toX: number, y: number, z: number, spacing = 0.62) => {
  const count = Math.round((toX - fromX) / spacing);
  for (let i = 0; i < count; i++) {
    addWallSlab(builder, fromX + ((i + 0.5) * (toX - fromX)) / count, y, spacing * 0.5, 0.22, z, z + 0.3, bankWhite, 15, 5);
  }
};

export const addArchedDoor = (builder: MeshBuilder, x: number, y: number, doorWidth: number, doorHeight: number, z: number) => {
  addWindow(builder, x, y, doorWidth, doorHeight, z, {
    r: doorWidth / 2,
    frameColor: bankWhite,
    segments: 8,
    uv: [4, 6],
  });
  addWallSlab(builder, x, y, doorWidth - 0.1, doorHeight - doorWidth / 2 - 0.1, z, z + 0.24, oakBrown, 15, 3);
  for (const side of [-1, 1]) {
    for (const panelY of [0.3, 1.5]) {
      addWallSlab(
        builder,
        x + side * doorWidth * 0.24,
        y + panelY,
        doorWidth * 0.32,
        panelY > 1 ? doorHeight - doorWidth / 2 - 1.9 : 0.9,
        z + 0.2,
        z + 0.29,
        [98, 52, 26],
        15,
        0,
      );
    }
  }
};

/** кованая решётка с веерным верхом */
export const addFanGate = (builder: MeshBuilder, x: number, z: number, halfWidth: number) => {
  for (const y of [0.36, 0.5, 0.92]) {
    addFlatStrip(builder, [x - halfWidth, y, z], [x + halfWidth, y], 0.045);
  }
  for (let i = 0, count = Math.round((halfWidth * 2) / 0.42); i < count; i++) {
    addIronArc(builder, x - halfWidth + ((i + 0.5) * 2 * halfWidth) / count, 0.71, z, 0.18, 0, 2 * Math.PI, 6, 0.035);
  }
  for (let i = 1; i < 14; i++) {
    const angle = (i / 14) * Math.PI;
    addFlatStrip(
      builder,
      [x + Math.cos(angle) * 0.5, 0.95 + Math.sin(angle) * 0.5, z],
      [x + Math.cos(angle) * (halfWidth - 0.03), 0.95 + Math.sin(angle) * (halfWidth - 0.03)],
      0.035,
    );
  }
  for (const [radius, segments] of [
    [0.5, 6],
    [halfWidth * 0.52, 8],
    [halfWidth - 0.08, 12],
  ]) {
    addIronArc(builder, x, 0.95, z, radius, 0, Math.PI, segments, 0.045);
  }
};
