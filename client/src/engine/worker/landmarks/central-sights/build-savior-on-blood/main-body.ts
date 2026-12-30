import { addFlatPolygon, addMedallion, addWallSlab } from '../../../../shared/geometry/relief-primitives.ts';
import { addWindow } from '../../facade-kit/kit.ts';
import { addMosaicIcon, ornamentWhite } from '../kit.ts';
import {
  addEnamelTile,
  addKokoshnik,
  domeGold,
  kokoshnikOutline,
  mosaicBlue,
  octagonOptions,
  placeAt,
  redBrick,
  roofTeal,
} from './brick-decor.ts';
import type { MeshBuilder } from '../../../../shared/geometry/mesh-builder.ts';
import type { Flag } from '../../../../shared/math/scalar.ts';

const wingDepth = 13.5;
const frontZ = wingDepth + 1.4;

/** кирпичный объём с белыми поясами */
const addWalls = (builder: MeshBuilder) => {
  builder.box(3, 0, 0, 40, 24, 27, 27, redBrick).box(3, 0, 0, 41, 2.2, 28, 2, [172, 164, 152]);
  for (const [y, bandHeight, outset] of [
    [2.2, 0.5, 0.5],
    [9.4, 0.6, 0.4],
    [16.6, 0.6, 0.4],
    [22, 0.5, 0.35],
    [23.4, 0.8, 1],
  ]) {
    builder.box(3, y, 0, 40 + outset * 2, bandHeight, 27 + outset * 2, 15, ornamentWhite);
  }
  builder.box(3, 24.2, 0, 39, 0.7, 26, 3, roofTeal);
};

/** выступ фасада с большим мозаичным кокошником наверху */
const addFacadeGable = (builder: MeshBuilder) => {
  builder.box(0, 0, wingDepth - 1, 21, 24, 4.8, 27, redBrick).box(0, 0, wingDepth - 1, 21.6, 2.2, 5.2, 2, [172, 164, 152]);
  for (const [y, bandHeight, outset] of [
    [2.2, 0.5, 0.2],
    [9.4, 0.6, 0.2],
    [16.6, 0.6, 0.2],
    [22, 0.5, 0.2],
    [23.4, 0.8, 0.5],
  ]) {
    addWallSlab(builder, 0, y, 21 + outset * 2, bandHeight, frontZ - 0.1, frontZ + outset, ornamentWhite);
  }
  addKokoshnik(builder, 0, 24.2, 21.6, 11, frontZ - 1.2, 1.2, {
    hasMosaic: 1,
    fillColor: redBrick,
    innerColor: [206, 184, 132],
    segments: 20,
  });
  addFlatPolygon(builder, kokoshnikOutline(0, 24.3, 14.6, 7.4, 16), frontZ + 0.16, [214, 170, 70], 36);
  for (const x of [-4.1, -2.1, 0, 2.1, 4.1]) {
    addMosaicIcon(
      builder,
      x,
      24.6,
      x ? 1.75 : 2.3,
      x ? (Math.abs(x) > 3 ? 3.3 : 4.1) : 5.6,
      frontZ + 0.3,
      x ? (Math.abs(x) > 3 ? [120, 46, 40] : [52, 104, 92]) : [40, 74, 150],
    );
  }
  for (let i = 1; i < 14; i++) {
    const angle = (i / 14) * Math.PI;
    addMedallion(
      builder,
      Math.cos(angle) * 9.6,
      24.4 + Math.sin(angle) * 8.3,
      frontZ + 0.06,
      0.5,
      0.5,
      i & 1 ? mosaicBlue : domeGold,
      0.1,
      6,
    );
  }
};

/** окна в два яруса с изразцами над ними */
const addFacadeWindows = (builder: MeshBuilder) => {
  for (const [x, frontZ2] of [
    [-6.4, frontZ],
    [0, frontZ],
    [6.4, frontZ],
    [-15.2, wingDepth],
    [15.2, wingDepth],
  ]) {
    for (const [floorY, windowHeight, windowWidth] of [
      [4.2, 3.2, 1.5],
      [11, 3.6, 1.6],
    ]) {
      for (const side of windowWidth ? [-1, 1] : [0]) {
        const x2 = x + side * 1.25;
        addWindow(builder, x2, floorY, windowWidth, windowHeight, frontZ2, {
          r: windowWidth / 2,
          frameColor: ornamentWhite,
          uv: [2, 5],
          frameWidth: 0.35,
          depth: 0.12,
        });
        addKokoshnik(builder, x2, floorY + windowHeight + 0.35, windowWidth + 1.1, 1.35, frontZ2, 0.3, {
          hasMosaic: 1,
          segments: 8,
          fillColor: roofTeal,
          innerColor: null,
        });
      }
    }
    addWallSlab(builder, x, 3.6, 5.2, 0.35, frontZ2, frontZ2 + 0.5, ornamentWhite);
    addWallSlab(builder, x, 10.4, 5.2, 0.35, frontZ2, frontZ2 + 0.5, ornamentWhite);
    for (let i = -2; i <= 2; i++) {
      addWallSlab(builder, x + i * 1.15, 18.2, 0.95, 0.95, frontZ2, frontZ2 + 0.08, ornamentWhite, 15, 1);
      addEnamelTile(
        builder,
        x + i * 1.15,
        18.25,
        0.84,
        0.84,
        frontZ2 + 0.12,
        i & 1 ? [206, 168, 82] : i ? mosaicBlue : [176, 58, 50],
        i + 9,
      );
    }
    for (let i = -3; i <= 3; i++) {
      addWallSlab(builder, x + i * 0.8, 20.6, 0.4, 0.9, frontZ2, frontZ2 + 0.2, ornamentWhite, 15, 1);
    }
  }
};

/** лопатки между окнами */
const addFacadePilasters = (builder: MeshBuilder) => {
  for (const [x, frontZ2] of [
    [-9.6, frontZ],
    [-3.2, frontZ],
    [3.2, frontZ],
    [9.6, frontZ],
    [-11.6, wingDepth],
    [11.6, wingDepth],
    [-19.2, wingDepth],
    [19.2, wingDepth],
  ]) {
    addWallSlab(builder, x, 2.6, 1.3, 21, frontZ2, frontZ2 + 0.4, [158, 112, 96], 27);
    for (const y of [4.4, 7, 12, 14.6, 19.4]) {
      addWallSlab(builder, x, y - 0.9, 1.5, 0.3, frontZ2, frontZ2 + 0.5, ornamentWhite);
      addEnamelTile(builder, x, y - 0.35, 0.84, 0.84, frontZ2 + 0.46, y > 7 && y < 15 ? [206, 168, 82] : mosaicBlue, 4);
    }
  }
};

/** крыльцо под шатром */
const addPorch = (builder: MeshBuilder, turn: number) => {
  const porchX = turn ? 14 : -14;
  const porchZ = 17.5;
  builder.box(porchX, 0, porchZ, 8, 0.6, 9, 2, [172, 164, 152]);
  for (const dx of [-3.2, 3.2]) {
    for (const dz of [-3.4, 3.4]) {
      builder.lathe(
        porchX + dx,
        0.6,
        porchZ + dz,
        [
          [0.7, 0],
          [0.7, 0.8],
          [0.45, 1],
          [0.6, 2.4],
          [0.45, 3.8],
          [0.75, 4.2],
          [0.75, 4.8],
        ],
        15,
        ornamentWhite,
        {
          segments: 8,
        },
      );
    }
  }
  builder.box(porchX, 5.4, porchZ, 8, 1.4, 8.2, 27, redBrick).box(porchX, 6.8, porchZ, 8.6, 0.4, 8.8, 15, ornamentWhite);
  addKokoshnik(builder, porchX, 6.9, 8.4, 5, porchZ + 3.6, 0.8, {
    hasMosaic: 1,
    fillColor: mosaicBlue,
    iconScale: 1.1,
    iconColor: [150, 50, 44],
    segments: 14,
  });
  for (const side of [1, -1]) {
    const porch = builder.w(porchX, porchZ);
    const baseYaw = -11.8 + turn;
    builder.at(porch[0], -porch[1], baseYaw + side * 90);
    addKokoshnik(builder, 0, 6.9, 8, 4.4, 3.4, 0.8, {
      hasMosaic: 1,
      fillColor: mosaicBlue,
      iconScale: 1.1,
      iconColor: [48, 110, 96],
      segments: 12,
    });
    placeAt(builder, 3, 0, turn);
  }
  builder
    .lathe(
      porchX,
      7.1,
      porchZ,
      [
        [3.5, 0],
        [3.4, 0.95],
      ],
      15,
      ornamentWhite,
      octagonOptions,
    )
    .lathe(
      porchX,
      8,
      porchZ,
      [
        [3.4, 0],
        [0.35, 9],
      ],
      21,
      roofTeal,
      {
        ...octagonOptions,
        uv: 'turn',
        uRepeats: 8,
        vRepeats: 4,
      },
    )
    .ball(porchX, 17.4, porchZ, 0.4, 0.5, 0.4, 11, domeGold, 8)
    .bar(porchX, 17.4, porchZ, porchX, 19, porchZ, 0.08, 11, domeGold);
};

/** основной объём храма с южным и северным фасадами */
export const addMainBody = (builder: MeshBuilder) => {
  addWalls(builder);
  for (const turn of [0, 180]) {
    placeAt(builder, 3, 0, turn);
    addFacadeGable(builder);
    addFacadeWindows(builder);
    addFacadePilasters(builder);
    addPorch(builder, turn);
  }
};
