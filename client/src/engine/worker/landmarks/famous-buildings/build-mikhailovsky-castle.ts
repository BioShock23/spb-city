import { addBalustrade, addColumn, addPediment, addWindow } from '../facade-kit/kit.ts';
import { addRoofStatue, addUrn } from '../facade-kit/build-winter-palace-facades.ts';
import { buildFacade } from '../facade-kit/build-facade.ts';
import { alignToEdge, spireGold } from './kit.ts';
import { addFlatPolygon, addMedallion, addWallSlab } from '../../../shared/geometry/relief-primitives.ts';
import type { MeshBuilder } from '../../../shared/geometry/mesh-builder.ts';
import type { FacadeSpec } from '../facade-kit/build-facade.ts';
import type { QuadCorners } from '../../tiles/tile-geometry.ts';

const ivoryStone = [222, 218, 206];

/** Михайловский замок: фасады, обелиски, шпиль */
export function buildMikhailovskyCastle(builder: MeshBuilder) {
  const wallColor = [204, 138, 88];
  const trimStone = [186, 176, 168];
  const darkStone = [168, 160, 156];
  const redStone = [104, 64, 58];
  const plinthStone = [150, 144, 138];
  const outline = [
    [1254, 102.2],
    [1284.6, 112.8],
    [1287.6, 115.8],
    [1289, 119.6],
    [1288.6, 122.6],
    [1275.4, 160.2],
    [1277.4, 163.2],
    [1277.6, 165],
    [1277, 167.6],
    [1274.8, 170.4],
    [1271.4, 171.6],
    [1258, 209.6],
    [1255.2, 212.8],
    [1251.2, 214.2],
    [1230, 207.4],
    [1228, 213.4],
    [1215, 208.8],
    [1217, 202.6],
    [1195.6, 195.4],
    [1193.4, 201.8],
    [1179, 196.8],
    [1181.2, 190.4],
    [1163.6, 184.4],
    [1160.4, 182.4],
    [1158.8, 180],
    [1157.8, 176.2],
    [1170.8, 137.8],
    [1158.4, 133.6],
    [1156.2, 131.4],
    [1155.2, 128],
    [1155.8, 125.4],
    [1158.6, 122],
    [1162.6, 121.2],
    [1174.6, 125.4],
    [1187.6, 87.6],
    [1190.6, 84.2],
    [1195.2, 82.8],
    [1199, 83.2],
    [1226.4, 92.8],
  ];
  const facadeSpec = {
    wallHeight: 21,
    depth: 0.4,
    wallColor,
    bayWidth: 4.1,
    w: trimStone,
    uv: [3, 5],
    plinth: [1.6, plinthStone],
    floorRows: [
      [2.6, 1.6, 3.2],
      [9.6, 1.5, 3.3, 0, 'b'],
      [15.8, 1.5, 2],
    ],
    belt: [
      [7.2, 0.9, 0.2],
      [19, 1.1, 0.12],
      [20.1, 0.35, 0.5],
      [20.45, 0.7, 0.9],
    ],
  } satisfies FacadeSpec;
  const frontSpec = {
    ...facadeSpec,
    belt: [
      [7.2, 0.9, 0.7],
      [18.7, 1.3, 1.1, redStone],
      [20, 0.4, 1.6],
      [20.4, 0.7, 2],
    ],
  } satisfies FacadeSpec;
  buildFacade(builder, outline.slice(1, -2), facadeSpec);
  for (const [from, to] of [
    [outline[0], outline[1]],
    [outline[37], outline[38]],
  ]) {
    buildFacade(builder, [from, to], frontSpec);
    const wallLength = alignToEdge(builder, from, to);
    for (let i = 0; i <= 7; i++) {
      const x = -wallLength / 2 + 0.6 + ((wallLength - 1.2) * i) / 7;
      addColumn(builder, x, 8.1, 1, 0.52, 10.6, trimStone, trimStone, 8);
      addWallSlab(builder, x, 1.6, 1.3, 5.6, 0, 0.75, wallColor, 15, 1);
    }
    addBalustrade(builder, -wallLength / 2, wallLength / 2, 8.1, 1.05, trimStone, 0.95, 0.6);
    for (let i = 0; i < 4; i++) {
      addUrn(builder, -wallLength / 2 + ((i + 0.5) * wallLength) / 4, 21.1, 0.6, 1, trimStone);
    }
  }
  const frontLength = alignToEdge(builder, [1227.2, 90.6], [1254.8, 100]);
  builder.box(0, 0, -1, frontLength - 0.4, 0.01, 1, 15, trimStone);
  for (const side of [1, -1]) {
    addWallSlab(builder, side * 8.5, 0, frontLength / 2 - 2.3 + 0.35, 8.1, 0, 0.7, trimStone, 2, 1);
    addWallSlab(builder, side * 9.6, 8.6, frontLength / 2 - 4.9 + 0.35, 10.1, 0, 0.7, darkStone, 15, 1);
    addWallSlab(builder, side * 2.6, 0, 1, 6.4, 0, 1, darkStone);
  }
  addWallSlab(builder, 0, 5.8, 4.6, 2.3, 0, 0.7, trimStone, 2, 5);
  addWallSlab(builder, 0, 5.6, 6.4, 0.8, 0, 1.1, darkStone);
  for (const side of [1, -1]) {
    const passageVertex = (y: number, z: number) => builder.addVertex(side * 2.15, y, z, -side, 0, 0, 15, darkStone, z, y);
    const corners: QuadCorners = [passageVertex(0, -0.5), passageVertex(0, 0.7), passageVertex(5.8, 0.7), passageVertex(5.8, -0.5)];
    if (side < 0) {
      builder.addQuad(...corners);
    } else {
      builder.addQuad(corners[1], corners[0], corners[3], corners[2]);
    }
  }
  addWallSlab(builder, 0, 8.1, frontLength + 0.4, 0.6, 0, 1.1, darkStone);
  addWallSlab(builder, 0, 8.6, 9.4, 10.1, 0, 0.3, trimStone, 2, 1);
  addWindow(builder, 0, 9.2, 4.2, 8, 0.3, {
    r: 2.1,
    uv: [4, 7],
    frameColor: darkStone,
    frameWidth: 0.7,
    depth: 0.35,
    segments: 8,
  });
  addWallSlab(builder, 0, 14.6, 4.4, 0.5, 0.3, 0.8, darkStone);
  addBalustrade(builder, -3, 3, 8.7, 0.95, trimStone, 0.95, 0.5);
  for (const side of [1, -1]) {
    addColumn(builder, side * 4, 8.7, 0.7, 0.42, 6, trimStone, trimStone, 7);
  }
  for (const side of [1, -1]) {
    for (const x of [10.4, 12.4]) {
      addColumn(builder, side * x, 8.7, 1.3, 0.55, 10, trimStone, trimStone, 9);
    }
    addWallSlab(builder, side * 12.6, 8.2, 4, 0.55, 0.7, 2.2, darkStone);
    addWindow(builder, side * 7.7, 2.6, 1.3, 3.4, 0.7, {
      r: 0.65,
      frameColor: darkStone,
      uv: [2, 4],
    });
    addWindow(builder, side * 7.9 + side * 1, 10, 1.3, 2.8, 0.7, {
      frameColor: darkStone,
      uv: [2, 4],
    });
    addWindow(builder, side * 8.9, 15.6, 1.3, 1.8, 0.7, {
      frameColor: darkStone,
      uv: [2, 3],
    });
    builder
      .box(side * 6.3, 0, 2.6, 3.2, 1.6, 3.2, 2, plinthStone)
      .box(side * 6.3, 1.6, 2.6, 2.6, 0.7, 2.6, 2, trimStone)
      .lathe(
        side * 6.3,
        2.3,
        2.6,
        [
          [1.45, 0],
          [0.95, 15.4],
          [0.01, 16.8],
        ],
        2,
        [190, 180, 172],
        {
          segments: 4,
          flat: 1,
          startAngle: Math.PI / 4,
        },
      )
      .solid(side * 6.3, 2.6, 3.2, 3.2);
    addRoofStatue(builder, side * 6.3, 3.6, 3.7, 1.7, trimStone, 1);
    for (const side2 of [1, -1]) {
      addMedallion(builder, side * 6.3 + side2 * 0.55, 6.6, 3.55, 0.42, 0.7, trimStone, 0.3, 7);
    }
    addMedallion(builder, side * 6.3, 13.9, 3.4, 0.6, 0.85, [84, 80, 68], 0.2, 10);
  }
  addWallSlab(builder, 0, 18.7, frontLength + 0.6, 1.5, 0, 2.1, redStone, 15, 5);
  addWallSlab(builder, 0, 20.2, frontLength + 1.6, 0.6, 0, 2.7, darkStone);
  for (let i = 0; i < 26; i++) {
    addWallSlab(builder, (i - 12.5) * 1, 19.1, 0.55, 0.6, 2.1, 2.16, [206, 168, 82], 11, 0);
  }
  builder
    .box(0, 20.8, -3.4, frontLength + 0.4, 4.6, 8.4, 15, darkStone)
    .box(0, 25.4, -3.4, frontLength + 1.4, 0.5, 9.4, 15, trimStone)
    .box(0, 25.9, -3.4, 15, 0.9, 7, 15, darkStone);
  addPediment(builder, 0, 20.8, frontLength + 2, 5.4, -0.4, 2.9, trimStone);
  addFlatPolygon(
    builder,
    [
      [-13, 21.3],
      [13, 21.3],
      [0, 25.2],
    ],
    2.94,
    [170, 160, 150],
  );
  for (let i = -9; i <= 9; i++) {
    const statueHeight = (1 - Math.abs(i) / 10.6) * 2;
    addRoofStatue(builder, i * 1.18, 21.3, 3, statueHeight, [206, 198, 186], (i + 9) % 3);
  }
  builder.at(1167, 133, 18.8);
  builder.lathe(
    0,
    18,
    0,
    [
      [5.6, 0],
      [5.6, 3],
      [6, 3.2],
      [6, 3.7],
      [4, 4],
      [3.6, 8],
      [4.2, 8.4],
      [4, 9],
    ],
    15,
    wallColor,
    {
      segments: 16,
    },
  );
  for (let i = 0; i < 8; i++) {
    builder.col(Math.cos(i * 0.7854) * 4.3, 22, Math.sin(i * 0.7854) * 4.3, 0.3, 4, 15, ivoryStone);
  }
  builder
    .lathe(
      0,
      27,
      0,
      [
        [3.8, 0],
        [3, 1.6],
        [1.6, 3],
        [1.2, 3.8],
        [0.95, 4.4],
        [0.14, 26],
      ],
      11,
      spireGold,
      {
        segments: 12,
      },
    )
    .cross(0, 52.6, 0, 1.8);
  for (let i = 0; i < 6; i++) {
    addUrn(builder, Math.cos(i * 1.0472) * 3.7, 27, Math.sin(i * 1.0472) * 3.7, 0.9, spireGold);
  }
  return builder;
}
