import { addRoofFigure } from '../../shared/landmarks/statues.ts';
import { addEagle } from './statues.ts';
import { addFlatPolygon, addMedallion, addWallSlab } from '../../shared/geometry/relief-primitives.ts';
import { addInscription } from '../../shared/geometry/lettering.ts';
import { PI, atan2, cos, extrudeOutline, hypot, max, round, sin } from '../../shared/landmarks/fortress-details.ts';
import type { MeshBuilder } from '../../shared/geometry/mesh-builder.ts';

const DEGREES_PER_RADIAN = 180 / PI;

const placeAlongSegment = (builder: MeshBuilder, start: number[], end: number[]) => {
  builder.at((start[0] + end[0]) / 2, (start[1] + end[1]) / 2, atan2(end[1] - start[1], end[0] - start[0]) * DEGREES_PER_RADIAN);
  return hypot(end[0] - start[0], end[1] - start[1]);
};

const curvedPedimentOutline = (leftX: number, rightX: number, baseY: number, rise: number, segments = 10) => {
  const outline = [
    [leftX, baseY],
    [rightX, baseY],
  ];
  const centerX = (leftX + rightX) / 2;
  const halfWidth = (rightX - leftX) / 2;
  for (let i = 0; i <= segments; i++) {
    const t = 1 - (2 * i) / segments;
    outline.push([centerX + t * halfWidth, baseY + rise * 0.12 + (1 - t * t) * rise * 0.88]);
  }
  return outline;
};

/** Петровские ворота Петропавловской крепости с орлом и барельефом */
function* buildPetrovskyGate(builder: MeshBuilder) {
  const wallColor = [226, 214, 180];
  const trimColor = [210, 196, 160];
  const reliefBackColor = [74, 54, 46];
  const reliefColor = [98, 74, 62];
  const statueColor = [118, 74, 54];
  const gold = [214, 160, 60];
  const roofColor = [40, 42, 46];
  placeAlongSegment(builder, [255.8, 1303], [250.8, 1319.2]);
  builder.arch(0, 0, 0.98, 9.1, 9.1, 0.5, 4.5, 6.5, 15, wallColor, {
    trimColor,
    in: [92, 74, 64],
  });
  builder.arch(0, 0, 0.76, 4.6, 6.6, 0.06, 3.5, 3.7, 15, [70, 52, 46], {
    trimColor: [84, 64, 56],
  });
  for (const side of [1, -1]) {
    addWallSlab(builder, side * 6.42, 0, 4.24, 9.1, 0.04, 0.52, wallColor, 15, 3);
    addWallSlab(builder, side * 5.4, 0, 6.6, 1.5, 0.04, 0.86, trimColor, 15, 3);
    addWallSlab(builder, side * 5.4, 1.5, 6.7, 0.16, 0.04, 0.96, wallColor, 15, 3);
    for (const [pilasterX, pilasterZ] of [
      [3.35, 1.24],
      [7.55, 0.52],
    ]) {
      for (let rustIndex = 0; rustIndex < 9; rustIndex++) {
        addWallSlab(
          builder,
          side * pilasterX,
          1.66 + rustIndex * 0.8,
          1.5,
          0.66,
          pilasterZ - 0.1,
          pilasterZ + 0.34,
          rustIndex & 1 ? trimColor : wallColor,
          15,
          7,
        );
      }
    }
    for (const [pilasterX, pilasterZ] of [
      [3.35, 1.24],
      [7.55, 0.52],
    ]) {
      addWallSlab(builder, side * pilasterX, 8.86, 1.7, 0.3, pilasterZ - 0.1, pilasterZ + 0.46, wallColor, 15, 7);
      addWallSlab(builder, side * pilasterX, 9.16, 1.9, 0.62, pilasterZ - 0.1, pilasterZ + 0.58, wallColor, 15, 7);
      addWallSlab(builder, side * pilasterX, 9.78, 2.3, 0.34, pilasterZ - 0.1, pilasterZ + 0.86, trimColor, 15, 7);
      addWallSlab(builder, side * pilasterX, 10.12, 2.4, 0.07, pilasterZ - 0.1, pilasterZ + 0.92, roofColor, 15, 7);
    }
    {
      const nicheOutline = [
        [side * 5.42 - 0.72, 2.2],
        [side * 5.42 + 0.72, 2.2],
      ];
      for (let i = 0; i <= 8; i++) {
        const angle = (i * PI) / 8;
        nicheOutline.push([side * 5.42 + cos(angle) * 0.72, 5 + sin(angle) * 0.72]);
      }
      addFlatPolygon(builder, nicheOutline, 0.56, [104, 92, 78]);
      addWallSlab(builder, side * 5.42, 1.95, 1.7, 0.25, 0.5, 0.92, wallColor, 15, 7);
      addRoofFigure(builder, side * 5.42, 2.2, 0.78, 1.62, 15, statueColor, side > 0 ? 0 : 1);
      for (let stoneIndex = 0; stoneIndex < 7; stoneIndex++) {
        const angle = ((stoneIndex + 0.5) * PI) / 7;
        builder.bar(
          side * 5.42 + cos(angle) * 0.74,
          5 + sin(angle) * 0.74,
          0.6,
          side * 5.42 + cos(angle) * 0.98,
          5 + sin(angle) * 0.98,
          0.6,
          0.13,
          15,
          trimColor,
        );
      }
    }
  }
  yield;
  addWallSlab(builder, 0, 9.1, 9.1, 1.1, 0.6, 1.24, wallColor, 15, 3);
  for (const side of [1, -1]) {
    addWallSlab(builder, side * 6.42, 9.1, 4.24, 1.1, -0.6, 0.56, wallColor, 15, 7);
  }
  extrudeOutline(
    builder,
    [
      [-4.3, 10.2],
      [4.3, 10.2],
      [4.3, 14.4],
      [-4.3, 14.4],
    ],
    -0.9,
    1.16,
    wallColor,
  );
  for (const side of [1, -1]) {
    const voluteOutline = [
      [4.25, 10.2],
      [8.5, 10.2],
      [8.66, 11.1],
      [8.45, 11.9],
      [7.8, 12.3],
      [7, 12.2],
      [6.2, 12.25],
      [5.4, 12.75],
      [4.7, 13.6],
      [4.25, 14.1],
    ];
    const mirroredOutline = voluteOutline.map(([x, y]) => [x * side, y]);
    extrudeOutline(
      builder,
      side > 0 ? mirroredOutline : [mirroredOutline[0], ...mirroredOutline.slice(1).reverse()],
      -0.5,
      0.62,
      wallColor,
    );
    for (let i = 1; i < voluteOutline.length - 1; i++) {
      builder.bar(
        voluteOutline[i][0] * side,
        voluteOutline[i][1],
        0.62,
        voluteOutline[i + 1][0] * side,
        voluteOutline[i + 1][1],
        0.62,
        0.1,
        15,
        trimColor,
      );
    }
    builder.tube(
      Array.from(
        {
          length: 15,
        },
        (unused, i) => {
          const angle = 1.2 - i * 0.72;
          const radius = 0.72 - i * 0.045;
          return [side * (7.86 + cos(angle) * radius), 11.5 + sin(angle) * radius, 0.68, 0.07, 0.07];
        },
      ),
      15,
      trimColor,
      {
        segments: 4,
        sub: 1,
        referenceAxis: [0, 0, 1],
      },
    );
    addFlatPolygon(
      builder,
      side > 0
        ? [
            [4.6, 10.5],
            [6.6, 10.5],
            [6.4, 11.6],
            [5.6, 11.9],
            [4.6, 12.6],
          ]
        : [
            [-4.6, 10.5],
            [-4.6, 12.6],
            [-5.6, 11.9],
            [-6.4, 11.6],
            [-6.6, 10.5],
          ],
      0.66,
      reliefBackColor,
    );
    for (const [reliefX, reliefY, reliefRadius] of [
      [5.1, 11, 0.4],
      [5.9, 11, 0.36],
      [5.2, 11.7, 0.34],
    ]) {
      addMedallion(builder, side * reliefX, reliefY, 0.68, reliefRadius, reliefRadius * 0.9, reliefColor, 0.14, 8);
    }
    for (let rustIndex = 0; rustIndex < 5; rustIndex++) {
      addWallSlab(builder, side * 3.72, 10.25 + rustIndex * 0.68, 1, 0.56, 1.1, 1.42, rustIndex & 1 ? trimColor : wallColor, 15, 7);
    }
    addWallSlab(builder, side * 3.72, 13.6, 1.16, 0.5, 1.1, 1.5, trimColor, 15, 7);
  }
  addWallSlab(builder, 0, 14.1, 8.9, 0.5, -0.9, 1.5, wallColor, 15, 7);
  addWallSlab(builder, 0, 14.6, 9.3, 0.22, -0.9, 1.7, trimColor, 15, 7);
  extrudeOutline(builder, curvedPedimentOutline(-4.55, 4.55, 14.82, 2.1), -0.9, 1.36, wallColor);
  {
    const roofLine = curvedPedimentOutline(-4.75, 4.75, 14.86, 2.3).slice(2);
    for (let i = 0; i < roofLine.length - 1; i++) {
      const [startX, startY] = roofLine[i];
      const [endX, endY] = roofLine[i + 1];
      for (const [bandOffset, bandHeight, bandZ, bandColor] of [
        [-0.3, 0.34, 1.66, trimColor],
        [0.04, 0.1, 1.8, roofColor],
      ] as [number, number, number, number[]][]) {
        builder
          .face(
            [
              [startX, startY + bandOffset + bandHeight, bandZ],
              [endX, endY + bandOffset + bandHeight, bandZ],
              [endX, endY + bandOffset + bandHeight, -1],
              [startX, startY + bandOffset + bandHeight, -1],
            ],
            [0, 1, 0],
            15,
            bandColor,
          )
          .face(
            [
              [startX, startY + bandOffset, bandZ],
              [endX, endY + bandOffset, bandZ],
              [endX, endY + bandOffset + bandHeight, bandZ],
              [startX, startY + bandOffset + bandHeight, bandZ],
            ],
            [0, 0, 1],
            15,
            bandColor,
          )
          .face(
            [
              [startX, startY + bandOffset, bandZ],
              [endX, endY + bandOffset, bandZ],
              [endX, endY + bandOffset, 1.2],
              [startX, startY + bandOffset, 1.2],
            ],
            [0, -1, 0],
            15,
            bandColor,
          );
      }
    }
  }
  yield;
  addWallSlab(builder, 0, 10.42, 5.5, 3.56, 1.16, 1.24, [58, 42, 36], 15, 3);
  addWallSlab(builder, 0, 10.5, 5.34, 3.4, 1.2, 1.25, reliefBackColor, 15, 1);
  addFlatPolygon(builder, curvedPedimentOutline(-3.4, 3.4, 14.95, 1.5), 1.4, reliefBackColor);
  for (let figureIndex = 0; figureIndex < 14; figureIndex++) {
    const figureSide = figureIndex & 1 ? 1 : -1;
    const figureX = figureSide * (0.95 + (figureIndex >> 1) * 0.27);
    const figureY = 10.55 + (figureIndex % 4) * 0.06;
    const figureHeight = 0.95 + ((figureIndex * 7) % 5) * 0.09;
    addMedallion(builder, figureX, figureY + figureHeight * 0.4, 1.25, 0.17, figureHeight * 0.44, reliefColor, 0.16, 8);
    addMedallion(builder, figureX + figureSide * 0.03, figureY + figureHeight * 0.98, 1.27, 0.1, 0.12, [112, 86, 72], 0.14, 7);
  }
  for (let cloudIndex = 0; cloudIndex < 13; cloudIndex++) {
    const cloudX = -2.4 + cloudIndex * 0.4;
    addMedallion(builder, cloudX, 13.35 + 0.22 * sin(cloudIndex * 2.1), 1.25, 0.3, 0.24, reliefColor, 0.12, 8);
  }
  addMedallion(builder, 0, 12.7, 1.25, 0.2, 0.42, reliefColor, 0.16, 8);
  addMedallion(builder, 0.1, 12.2, 1.27, 0.1, 0.11, [112, 86, 72], 0.12, 7);
  for (let stoneIndex = 0; stoneIndex < 6; stoneIndex++) {
    addMedallion(builder, -0.5 + stoneIndex * 0.2, 10.68 + (stoneIndex % 2) * 0.12, 1.25, 0.13, 0.1, reliefColor, 0.1, 6);
  }
  addWallSlab(builder, 0, 10.85, 0.5, 0.4, 1.25, 1.3, reliefColor, 15, 7);
  addMedallion(builder, 0, 11.35, 1.26, 0.16, 0.16, reliefColor, 0.1, 8);
  for (let cloudIndex = 0; cloudIndex < 9; cloudIndex++) {
    addMedallion(builder, -2.4 + cloudIndex * 0.6, 15.3 + (1 - (cloudIndex / 4 - 1) ** 2) * 0.55, 1.41, 0.32, 0.26, reliefColor, 0.16, 8);
  }
  yield;
  addEagle(builder, 0, 6.75, 1.32, 2.7, 15, roofColor);
  for (const [crownX, crownY, crownSize] of [
    [0, 9.75, 0.5],
    [-0.42, 9.38, 0.3],
    [0.42, 9.38, 0.3],
  ]) {
    builder.lathe(
      crownX,
      crownY,
      1.42,
      [
        [crownSize * 0.5, 0],
        [crownSize * 0.62, crownSize * 0.3],
        [crownSize * 0.5, crownSize * 0.75],
        [crownSize * 0.1, crownSize * 0.95],
        [crownSize * 0.08, crownSize * 1.25],
      ],
      11,
      gold,
      {
        segments: 9,
      },
    );
  }
  addMedallion(builder, 0, 8.1, 1.72, 0.42, 0.52, gold, 0.12, 12);
  addMedallion(builder, 0, 8.1, 1.78, 0.34, 0.43, [170, 24, 34], 0.12, 12);
  builder.bar(-1.25, 8.2, 1.7, -0.6, 7.2, 1.7, 0.05, 11, gold).ball(0.95, 7.4, 1.7, 0.24, 0.24, 0.24, 11, gold, 9);
  for (const side of [1, -1]) {
    const lampX = side * 9.1;
    const lampZ = 2.2;
    builder
      .lathe(
        lampX,
        0,
        lampZ,
        [
          [0.24, 0],
          [0.24, 0.3],
          [0.12, 0.6],
          [0.07, 1],
          [0.06, 3],
          [0.14, 3.15],
        ],
        23,
        [34, 62, 50],
        {
          segments: 8,
        },
      )
      .lathe(
        lampX,
        3.2,
        lampZ,
        [
          [0.12, 0],
          [0.24, 0.62],
          [0.27, 0.66],
          [0.05, 0.92],
          [0.02, 1.1],
        ],
        23,
        [34, 62, 50],
        {
          segments: 6,
        },
      );
  }
}

/** Иоанновские ворота крепости с надписью 1740 года */
function* buildIoannovskyGate(builder: MeshBuilder) {
  const wallColor = [232, 230, 222];
  const recessColor = [120, 122, 124];
  const trophyColor = [44, 58, 54];
  placeAlongSegment(builder, [345, 1374.8], [334.8, 1379.2]);
  builder.arch(0, 0, -1.95, 9.5, 8.9, 3.7, 4.1, 5.7, 15, wallColor, {
    trimColor: wallColor,
    in: [214, 212, 206],
  });
  builder.arch(0, 0, -3.4, 4.2, 5.8, 0.1, 3.5, 3.7, 15, [96, 50, 46], {
    trimColor: [84, 50, 46],
  });
  for (const side of [1, -1]) {
    addWallSlab(builder, side * 3.6, 0, 2.9, 0.7, -0.1, 0.5, recessColor, 2, 7);
    for (const columnX of [2.75, 4.45]) {
      for (let courseIndex = 0; courseIndex < 6; courseIndex++) {
        addWallSlab(builder, side * columnX, 0.7 + courseIndex * 0.92, 1.06, 0.66, -0.1, 0.44, wallColor, 15, 7);
        if (courseIndex < 5) {
          addWallSlab(builder, side * columnX, 1.36 + courseIndex * 0.92, 0.98, 0.26, -0.1, 0.3, recessColor, 15, 1);
        }
      }
    }
    for (const columnX of [2.75, 4.45]) {
      addWallSlab(builder, side * columnX, 6, 1.2, 0.36, -0.1, 0.5, wallColor, 15, 7);
    }
    for (let courseIndex = 0; courseIndex < 5; courseIndex++) {
      addWallSlab(builder, side * 4.76, 1.36 + courseIndex * 0.92, 0.1, 0.26, -3.8, -0.05, recessColor, 15, 2);
    }
    const wallX = side * 1.98;
    const wallNormal = [-side, 0, 0];
    builder.box(side * 2.02, 0.05, -1.55, 0.06, 5, 1.9, 15, [150, 34, 34]);
    for (let stripeIndex = 0; stripeIndex < 13; stripeIndex++) {
      const stripeStart = 0.1 + stripeIndex * 0.4;
      const clampedStart = max(0.08, stripeStart);
      const stripeEnd = stripeStart + 0.2;
      const slope = 1.1;
      if (!(stripeEnd + slope > 5.02)) {
        builder.face(
          [
            [wallX, stripeStart, -0.65],
            [wallX, stripeEnd, -0.65],
            [wallX, stripeEnd + slope, -2.45],
            [wallX, stripeStart + slope, -2.45],
          ],
          wallNormal,
          15,
          wallColor,
        );
        builder.face(
          [
            [wallX, stripeEnd, -0.65],
            [wallX, stripeEnd + 0.17, -0.65],
            [wallX, stripeEnd + 0.17 + slope, -2.45],
            [wallX, stripeEnd + slope, -2.45],
          ],
          wallNormal,
          15,
          [30, 30, 32],
        );
      }
    }
  }
  yield;
  for (let stoneIndex = 0; stoneIndex < 9; stoneIndex++) {
    const angle = ((stoneIndex + 0.5) * PI) / 9;
    builder.bar(
      cos(angle) * 2.1,
      3.65 + sin(angle) * 2.1,
      0.02,
      cos(angle) * 2.75,
      3.65 + sin(angle) * 2.75,
      0.1,
      0.2,
      15,
      stoneIndex & 1 ? wallColor : [214, 212, 206],
    );
  }
  addInscription(builder, '1740 ГОДА', [0, 6.55, 0.06], [1, 0, 0], [0, 0, 1], 0.36, 15, [40, 42, 44]);
  addWallSlab(builder, 0, 7.05, 10.1, 0.24, -3.8, 0.52, wallColor, 15, 7);
  addWallSlab(builder, 0, 7.3, 9.9, 0.95, -3.8, 0.3, wallColor, 15, 7);
  for (let recessIndex = 0; recessIndex < 11; recessIndex++) {
    addWallSlab(builder, -4.45 + recessIndex * 0.89, 7.42, 0.5, 0.7, 0.3, 0.33, recessColor, 15, 1);
  }
  addWallSlab(builder, 0, 8.25, 10.9, 0.3, -3.9, 0.95, wallColor, 15, 7);
  addWallSlab(builder, 0, 8.55, 11.2, 0.2, -3.9, 1.1, wallColor, 15, 7);
  extrudeOutline(
    builder,
    [
      [-5.3, 8.75],
      [5.3, 8.75],
      [0, 11.4],
    ],
    -3.8,
    0.42,
    wallColor,
  );
  for (const side of [1, -1]) {
    builder
      .face(
        [
          [side * 5.75, 8.72, 1.15],
          [0, 11.62, 1.15],
          [0, 11.62, -4],
          [side * 5.75, 8.72, -4],
        ],
        [side * 0.4, 1, 0],
        15,
        [92, 98, 98],
      )
      .face(
        [
          [side * 5.6, 8.75, 1.1],
          [side * 4.9, 8.75, 1.1],
          [0, 11.2, 1.1],
          [0, 11.58, 1.1],
        ],
        [0, 0, 1],
        15,
        wallColor,
      )
      .face(
        [
          [side * 4.9, 8.75, 1.1],
          [0, 11.2, 1.1],
          [0, 11.2, 0.42],
          [side * 4.9, 8.75, 0.42],
        ],
        [-side * 0.4, -1, 0],
        15,
        [200, 198, 190],
      );
  }
  yield;
  for (let rayIndex = 0; rayIndex < 13; rayIndex++) {
    const angle = ((rayIndex + 0.5) * PI) / 13;
    const rayLength = (0.75 + 0.25 * sin(angle)) * (0.9 + 1.2 * Math.abs(cos(angle)) * 0.6 + (rayIndex & 1) * 0.15);
    builder.bar(0, 9.15, 0.6, cos(angle) * rayLength * 1.75, 9.15 + sin(angle) * rayLength * 1.25, 0.6, 0.045, 23, trophyColor);
    if (rayIndex & 1) {
      addMedallion(builder, cos(angle) * rayLength * 1.35, 9.15 + sin(angle) * rayLength * 0.95, 0.55, 0.26, 0.2, trophyColor, 0.16, 7);
    }
  }
  addMedallion(builder, 0, 9.6, 0.6, 0.42, 0.5, trophyColor, 0.26, 10);
  for (const side of [1, -1]) {
    builder.ball(side * 0.75, 9.08, 0.72, 0.26, 0.26, 0.3, 23, trophyColor, 8);
    builder.bar(side * 0.3, 9, 0.8, side * 1.7, 9, 0.7, 0.13, 23, trophyColor);
  }
  builder.lathe(
    0,
    10.2,
    0.7,
    [
      [0.2, 0],
      [0.26, 0.12],
      [0.2, 0.3],
      [0.04, 0.4],
      [0.03, 0.52],
    ],
    11,
    [224, 170, 62],
    {
      segments: 9,
    },
  );
}

/** скульптура зайца: сидит, на четырёх лапах или стоит */
const buildHareStatue = (builder: MeshBuilder, x: number, baseY: number, z: number, scale: number, yaw: number, poseKind: number, color: number[], material = 23) => {
  const cosYaw = cos(yaw);
  const sinYaw = sin(yaw);
  const toWorld = (localX: number, localY: number, localZ: number, radius: number) => [
    x + (localX * cosYaw + localZ * sinYaw) * scale,
    baseY + localY * scale,
    z + (-localX * sinYaw + localZ * cosYaw) * scale,
    radius * scale,
    radius * scale,
  ];
  const limb = (...points: number[][]) =>
    builder.tube(
      points.map((point) => toWorld(...(point as [number, number, number, number]))),
      material,
      color,
      {
        segments: 7,
        sub: 2,
      },
    );
  if (poseKind == 1) {
    limb([0, 0.06, -0.3, 0.05], [0, 0.2, -0.22, 0.17], [0, 0.3, -0.02, 0.16], [0, 0.42, 0.16, 0.1], [0, 0.5, 0.24, 0.08]);
  } else {
    limb([0, 0.02, -0.1, 0.04], [0, 0.14, -0.06, 0.15], [0, 0.32, 0, 0.14], [0, 0.5, 0.05, 0.1], [0, 0.6, 0.09, 0.075]);
  }
  const headY = poseKind == 1 ? 0.57 : 0.68;
  const headZ = poseKind == 1 ? 0.3 : 0.12;
  limb(
    [0, headY, headZ - 0.09, 0.03],
    [0, headY + 0.015, headZ - 0.01, 0.085],
    [0, headY - 0.01, headZ + 0.1, 0.055],
    [0, headY - 0.02, headZ + 0.16, 0.02],
  );
  for (const side of [1, -1]) {
    limb(
      [side * 0.045, headY + 0.06, headZ - 0.03, 0.02],
      [side * 0.07, headY + 0.18, headZ - (poseKind ? 0.16 : 0.07), 0.034],
      [side * 0.075, headY + 0.31, headZ - (poseKind ? 0.26 : 0.1), 0.008],
    );
    limb([side * 0.12, 0.12, poseKind == 1 ? -0.18 : -0.04, 0.09], [side * 0.13, 0.05, 0.04, 0.05], [side * 0.13, 0.025, 0.17, 0.028]);
    if (poseKind == 2) {
      limb([side * 0.08, 0.46, 0.08, 0.04], [side * 0.07, 0.62, 0.2, 0.03], [side * 0.05, 0.76, 0.26, 0.022]);
    } else if (poseKind == 1) {
      limb([side * 0.07, 0.36, 0.18, 0.05], [side * 0.07, 0.18, 0.24, 0.03], [side * 0.07, 0.02, 0.27, 0.03]);
    } else {
      limb([side * 0.09, 0.46, 0.08, 0.04], [side * 0.09, 0.36, 0.19, 0.028], [side * 0.04, 0.38, 0.25, 0.022]);
    }
  }
  builder.ball(
    x - 0.18 * sinYaw * scale,
    baseY + (poseKind == 1 ? 0.13 : 0.09) * scale,
    z - 0.18 * cosYaw * scale,
    0.05 * scale,
    0.05 * scale,
    0.05 * scale,
    material,
    color,
    6,
  );
};

/** пандус на стену крепости и скульптуры зайцев */
function* buildRampAndHares(builder: MeshBuilder) {
  const hareColor = [86, 62, 50];
  const pedestalColor = [196, 186, 164];
  {
    const rampStart = [340.2, 1342.3];
    const rampEnd = [355.6, 1345.6];
    const wallColor = [132, 70, 58];
    const copingColor = [196, 186, 164];
    const rampLength = placeAlongSegment(builder, rampStart, rampEnd);
    const rampHeight = 7.6;
    const halfWidth = 2.3;
    builder.face(
      [
        [-rampLength / 2, 0.03, halfWidth],
        [rampLength / 2, rampHeight, halfWidth + 0.9],
        [rampLength / 2, rampHeight, -halfWidth - 0.6],
        [-rampLength / 2, 0.03, -halfWidth],
      ],
      [0, 1, 0],
      15,
      [142, 92, 76],
    );
    for (const side of [1, -1]) {
      const startZ = side * halfWidth;
      const endZ = side * (halfWidth + (side > 0 ? 0.9 : 0.6));
      const parapetDepth = side * 0.4;
      const addParapetFace = (startTop: number, endTop: number, zAt: (isEnd: number) => number, normal: number[], color: number[]) =>
        builder.face(
          [
            [-rampLength / 2, -0.1, zAt(0)],
            [rampLength / 2, -0.1, zAt(1)],
            [rampLength / 2, rampHeight + endTop, zAt(1)],
            [-rampLength / 2, startTop, zAt(0)],
          ],
          normal,
          15,
          color,
        );
      addParapetFace(1.1, 1.1, (isEnd) => (isEnd ? endZ : startZ) + parapetDepth, [0, 0, side], wallColor);
      addParapetFace(1.1, 1.1, (isEnd) => (isEnd ? endZ : startZ), [0, 0, -side], wallColor);
      builder.face(
        [
          [-rampLength / 2 - 0.1, 1.1, startZ - parapetDepth * 0.2],
          [rampLength / 2, rampHeight + 1.1, endZ - parapetDepth * 0.2],
          [rampLength / 2, rampHeight + 1.1, endZ + parapetDepth * 1.2],
          [-rampLength / 2 - 0.1, 1.1, startZ + parapetDepth * 1.2],
        ],
        [0, 1, 0],
        15,
        copingColor,
      );
      for (const edge of [-0.2, 1.2]) {
        builder.face(
          [
            [-rampLength / 2 - 0.1, 0.86, startZ + parapetDepth * edge],
            [rampLength / 2, rampHeight + 0.86, endZ + parapetDepth * edge],
            [rampLength / 2, rampHeight + 1.1, endZ + parapetDepth * edge],
            [-rampLength / 2 - 0.1, 1.1, startZ + parapetDepth * edge],
          ],
          [0, 0, edge > 0 ? side : -side],
          15,
          copingColor,
        );
      }
      builder.box(-rampLength / 2 - 0.05, -0.1, startZ + parapetDepth / 2, 0.1, 1.2, 0.5, 15, copingColor);
    }
    builder.box(rampLength / 2 - 0.1, rampHeight, 0, 0.1, 0.08, halfWidth * 2 + 1.4, 23, [30, 32, 32]);
    for (let barIndex = 0; barIndex <= 22; barIndex++) {
      builder.bar(
        rampLength / 2 - 0.1,
        rampHeight,
        -halfWidth - 0.5 + (barIndex * (halfWidth * 2 + 1.2)) / 22,
        rampLength / 2 - 0.1,
        rampHeight + 2.1,
        -halfWidth - 0.5 + (barIndex * (halfWidth * 2 + 1.2)) / 22,
        0.022,
        23,
        [30, 32, 32],
      );
    }
  }
  yield;
  builder.at(339.6, 1344.9, -80);
  builder.lathe(
    0,
    -0.1,
    0,
    [
      [1.02, 0],
      [1.02, 1.12],
      [1.1, 1.14],
      [1.1, 1.3],
      [0, 1.31],
    ],
    2,
    pedestalColor,
    {
      segments: 22,
    },
  );
  const unused = 0;
  for (const [hareX, hareZ, hareScale, hareYaw, harePose] of [
    [-0.62, 0.05, 0.78, 0.9, 0],
    [-0.22, -0.1, 0.95, 0.8, 0],
    [0.12, 0.12, 0.92, 1.1, 0],
    [0.55, 0.05, 0.88, 1.4, 1],
  ]) {
    buildHareStatue(builder, hareX, 1.21, hareZ, hareScale, hareYaw, harePose, hareColor);
  }
  buildHareStatue(builder, 1.32, 0.52, 0.05, 0.86, -PI / 2, 2, hareColor);
  yield;
  for (const [x, y, yawDegrees] of [
    [307, 1298, 30],
    [311, 1292, -20],
  ]) {
    builder.at(x, y, yawDegrees);
    buildHareStatue(builder, 0, 0.02, 0, 1.5, 0, 0, [132, 126, 116], 2);
    yield;
  }
}

const roofWalkOuterEdge = [
  [301.4, 1211.8],
  [247.5, 1185.6],
  [219.5, 1207.3],
  [114.5, 1116.1],
];

const roofWalkInnerEdge = [
  [300.4, 1214],
  [247.6, 1188.6],
  [219.6, 1210],
  [111.4, 1116.3],
];

/** деревянные мостки с перилами по крыше стены («Невская панорама») */
function* buildRoofWalk(builder: MeshBuilder) {
  const railColor = [92, 96, 98];
  const woodColor = [132, 112, 90];
  for (let sectionIndex = 0; sectionIndex < 3; sectionIndex++) {
    const outerStart = roofWalkOuterEdge[sectionIndex];
    const outerEnd = roofWalkOuterEdge[sectionIndex + 1];
    const innerStart = roofWalkInnerEdge[sectionIndex];
    const innerEnd = roofWalkInnerEdge[sectionIndex + 1];
    builder.at(0, 0, 0);
    const plankCount = Math.ceil(hypot(outerEnd[0] - outerStart[0], outerEnd[1] - outerStart[1]) / 6);
    const pointBetween = (start: number[], end: number[], t: number) => [start[0] + (end[0] - start[0]) * t, start[1] + (end[1] - start[1]) * t];
    for (let plankIndex = 0; plankIndex < plankCount; plankIndex++) {
      const outerNear = pointBetween(outerStart, outerEnd, plankIndex / plankCount);
      const outerFar = pointBetween(outerStart, outerEnd, (plankIndex + 1) / plankCount);
      const innerFar = pointBetween(innerStart, innerEnd, (plankIndex + 1) / plankCount);
      const innerNear = pointBetween(innerStart, innerEnd, plankIndex / plankCount);
      builder.face(
        [
          [outerNear[0], 11.95, -outerNear[1]],
          [outerFar[0], 11.95, -outerFar[1]],
          [innerFar[0], 11.95, -innerFar[1]],
          [innerNear[0], 11.95, -innerNear[1]],
        ],
        [0, 1, 0],
        15,
        plankIndex & 1 ? woodColor : [124, 105, 85],
      );
      for (const [sideNear, sideFar] of [
        [outerNear, outerFar],
        [innerFar, innerNear],
      ]) {
        builder.face(
          [
            [sideNear[0], 11.95 - 0.5, -sideNear[1]],
            [sideFar[0], 11.95 - 0.5, -sideFar[1]],
            [sideFar[0], 11.95, -sideFar[1]],
            [sideNear[0], 11.95, -sideNear[1]],
          ],
          [sideNear == outerNear ? 1 : -1, 0, sideNear == outerNear ? 1 : -1],
          15,
          [96, 82, 66],
        );
      }
    }
    for (const [railStart, railEnd] of [
      [outerStart, outerEnd],
      [innerStart, innerEnd],
    ]) {
      const railLength = placeAlongSegment(builder, railStart, railEnd);
      const postCount = round(railLength / 2.6);
      for (let postIndex = 0; postIndex <= postCount; postIndex++) {
        builder.box(-railLength / 2 + (railLength * postIndex) / postCount, 11.95, 0, 0.05, 1.1, 0.05, 17, railColor);
      }
      builder.box(0, 11.95 + 1.08, 0, railLength, 0.05, 0.07, 17, woodColor);
      for (const wireHeight of [0.25, 0.5, 0.78]) {
        builder.box(0, 11.95 + wireHeight, 0, railLength, 0.025, 0.025, 17, railColor);
      }
    }
    yield;
  }
}

const helipadCenters = [
  [-114.2, 1384.3],
  [-157.4, 1354],
];

/** разметка вертолётных площадок: круг и буква H */
function* buildHelipadMarkings(builder: MeshBuilder) {
  for (const [x, y] of helipadCenters) {
    builder.at(x, y, 45);
    const paint = [226, 222, 210];
    for (let i = 0; i < 20; i++) {
      const startAngle = (i * PI) / 10;
      const endAngle = startAngle + PI / 10;
      const innerRadius = 4.3;
      const outerRadius = 4.75;
      const ringVertex = (angle: number, radius: number) =>
        builder.addVertex(cos(angle) * radius, 0.17, sin(angle) * radius, 0, 1, 0, 15, paint, angle, radius);
      builder.addQuad(
        ringVertex(endAngle, innerRadius),
        ringVertex(endAngle, outerRadius),
        ringVertex(startAngle, outerRadius),
        ringVertex(startAngle, innerRadius),
      );
    }
    for (const [barX, barWidth, barZ, barLength] of [
      [-1.25, 0.55, 0, 4],
      [1.25, 0.55, 0, 4],
      [0, 2, 0, 0.55],
    ]) {
      const barVertex = (sideX: number, sideZ: number) =>
        builder.addVertex(barX + (sideX * barWidth) / 2, 0.171, barZ + (sideZ * barLength) / 2, 0, 1, 0, 15, paint, sideX, sideZ);
      builder.addQuad(barVertex(-1, 1), barVertex(1, 1), barVertex(1, -1), barVertex(-1, -1));
    }
    yield;
  }
}

/** два колоколовидных спускаемых аппарата у музея космонавтики */
function* buildDescentCapsules(builder: MeshBuilder) {
  for (const [x, y, color] of [
    [292, 1393, [96, 76, 62]],
    [295.4, 1393, [116, 108, 98]],
  ] as [number, number, number[]][]) {
    builder.at(x, y, 0);
    builder.lathe(
      0,
      0.12,
      0,
      [
        [0.9, 0],
        [1.08, 0.12],
        [1.1, 0.3],
        [1.02, 0.8],
        [0.78, 1.5],
        [0.5, 1.95],
        [0.36, 2.05],
        [0.36, 2.12],
        [0, 2.14],
      ],
      23,
      color,
      {
        segments: 18,
      },
    );
    builder.lathe(
      0,
      0,
      0,
      [
        [0.8, 0],
        [0.95, 0.14],
        [0.7, 0.16],
      ],
      23,
      [60, 60, 62],
      {
        segments: 14,
      },
    );
    for (const windowAngle of [0.6, 2.7, 4.8]) {
      builder.lathe(
        cos(windowAngle) * 0.92,
        0.95,
        sin(windowAngle) * 0.92,
        [
          [0.14, 0],
          [0.14, 0.05],
          [0, 0.06],
        ],
        23,
        [40, 42, 46],
        {
          segments: 8,
        },
      );
    }
    yield;
  }
}

/** кирпичные ворота с зубцами у Кронверка */
function* buildKronverkGate(builder: MeshBuilder) {
  const brickColor = [142, 86, 68];
  const darkBrickColor = [116, 68, 54];
  const metalColor = [150, 156, 156];
  placeAlongSegment(builder, [-81, 1555.8], [-71.4, 1558.8]);
  builder.arch(0, 0, 0, 6, 6.6, 1.5, 4, 5.2, 15, brickColor, {
    trimColor: darkBrickColor,
    in: [120, 64, 46],
  });
  for (const side of [1, -1]) {
    builder
      .box(side * 3.9, -0.1, 0, 1.8, 8, 2, 15, brickColor)
      .box(side * 3.9, -0.1, 0, 2, 0.7, 2.2, 2, [150, 140, 130])
      .box(side * 3.9, 7.1, 0, 2.1, 0.4, 2.3, 15, darkBrickColor)
      .box(side * 3.9, 7.5, 0, 2.2, 0.5, 2.4, 15, brickColor);
    for (const merlonX of [-0.8, 0, 0.8]) {
      for (const merlonZ of [-0.95, 0.95]) {
        builder
          .box(side * 3.9 + merlonX, 8, merlonZ, 0.5, 0.6, 0.5, 15, brickColor)
          .box(side * 3.9 + merlonX, 8.6, merlonZ, 0.58, 0.07, 0.58, 15, metalColor);
      }
    }
    for (const face of [1, -1]) {
      builder.face(
        [
          [side * 3.9 - 0.45, 1.6, face * 1.02],
          [side * 3.9 + 0.45, 1.6, face * 1.02],
          [side * 3.9 + 0.45, 5.8, face * 1.02],
          [side * 3.9 - 0.45, 5.8, face * 1.02],
        ],
        [0, 0, face],
        15,
        darkBrickColor,
      );
    }
    builder.lathe(
      side * 3.9,
      4.6,
      1.35,
      [
        [0.1, 0],
        [0.2, 0.4],
        [0.22, 0.45],
        [0.03, 0.7],
      ],
      23,
      [26, 28, 28],
      {
        segments: 6,
      },
    );
  }
  for (let dentilIndex = 0; dentilIndex < 13; dentilIndex++) {
    for (const face of [1, -1]) {
      builder.box(-2.88 + dentilIndex * 0.48, 6, face * 0.82, 0.24, 0.62, 0.16, 15, brickColor);
    }
  }
  builder.box(0, 6.6, 0, 6, 0.3, 1.9, 15, darkBrickColor);
  for (let merlonIndex = 0; merlonIndex < 8; merlonIndex++) {
    builder.box(-2.6 + merlonIndex * 0.74, 6.9, 0, 0.42, 0.42, 1.6, 15, brickColor);
  }
}

export const fortressDetails = [
  {
    x: -76,
    y: 1557,
    r: 6,
    see: [120, 220, 300],
    build: buildKronverkGate,
  },
  {
    x: 254,
    y: 1311,
    r: 9,
    see: [190, 330, 460],
    build: buildPetrovskyGate,
  },
  {
    x: 340,
    y: 1377,
    r: 7,
    see: [170, 300, 420],
    build: buildIoannovskyGate,
  },
  {
    x: 325,
    y: 1320,
    r: 26,
    see: [25, 45, 60],
    build: buildRampAndHares,
  },
  {
    x: 293.5,
    y: 1393,
    r: 3,
    see: [50, 80, 110],
    build: buildDescentCapsules,
  },
  {
    x: -135,
    y: 1370,
    r: 26,
    see: [60, 110, 150],
    build: buildHelipadMarkings,
  },
  {
    x: 208,
    y: 1164,
    r: 105,
    see: [60, 130, 200],
    build: buildRoofWalk,
  },
];

export const fortressClearings = [
  [-76, 1557, 5, 8],
  [254, 1311, 8.5, 14],
  [258, 1313, 4, 0],
  [340, 1377, 6, 12],
  [340, 1344, 2.6],
  [307, 1298, 1.6],
  [311, 1292, 1.6],
  [293.5, 1393, 3.6],
];

/** отрезки столкновений для деталей крепости */
export const fortressColliders = () => {
  const segments = [];
  const addCircle = (x: number, y: number, radius: number) => {
    for (let i = 0; i < 8; i++) {
      const startAngle = (i * PI) / 4;
      const endAngle = startAngle + PI / 4;
      segments.push([x + cos(startAngle) * radius, y + sin(startAngle) * radius, x + cos(endAngle) * radius, y + sin(endAngle) * radius]);
    }
  };
  addCircle(339.6, 1344.9, 1.1);
  segments.push([340.4, 1340, 357, 1341.8], [340, 1344, 355.8, 1349.2], [340.4, 1340, 340, 1344]);
  addCircle(307, 1298, 0.4);
  addCircle(311, 1292, 0.4);
  addCircle(292, 1393, 1.1);
  addCircle(295.4, 1393, 1.1);
  addCircle(-79.9, 1556.1, 0.95);
  addCircle(-72.4, 1558.5, 0.95);
  const gateStart = [345, 1374.8];
  const gateEnd = [334.8, 1379.2];
  const gateLength = 11.1;
  const along = [(gateEnd[0] - gateStart[0]) / gateLength, (gateEnd[1] - gateStart[1]) / gateLength];
  const across = [along[1], -along[0]];
  const toWorld = (alongMeters: number, acrossMeters: number) => [
    gateStart[0] + along[0] * (alongMeters + gateLength / 2) + across[0] * acrossMeters,
    gateStart[1] + along[1] * (alongMeters + gateLength / 2) + across[1] * acrossMeters,
  ];
  const addSegment = (start: number[], end: number[]) => segments.push([...start, ...end]);
  for (const side of [1, -1]) {
    addSegment(toWorld(side * 5, 0.4), toWorld(side * 2.1, 0.4));
    addSegment(toWorld(side * 2.1, 0.4), toWorld(side * 1.9, -3.8));
    addSegment(toWorld(side * 5, 0.4), toWorld(side * 5, -3.8));
  }
  return segments;
};
