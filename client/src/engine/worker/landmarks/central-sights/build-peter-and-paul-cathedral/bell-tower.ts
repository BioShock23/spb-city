import { addBalustrade, addPediment, addWindow } from '../../facade-kit/kit.ts';
import { addUrn } from '../../facade-kit/build-winter-palace-facades.ts';
import { addWallSlab } from '../../../../shared/geometry/relief-primitives.ts';
import { addCapital } from '../../../../shared/landmarks/statues.ts';
import { gildedColor, shopGlass } from '../kit.ts';
import { addClockFace } from '../../famous-buildings/kit.ts';
import { addWingedOrnament, baseYaw, towerX, white, yellow } from './kit.ts';
import type { MeshBuilder } from '../../../../shared/geometry/mesh-builder.ts';

/** объёмы колокольни, сужаются ярусами */
export const addTowerBody = (builder: MeshBuilder) => {
  builder
    .at(37.1, 1240.9, baseYaw)
    .box(towerX, 0, 0, 16, 20, 26, 15, yellow)
    .box(towerX, 20, 0, 17, 1, 27, 15, white)
    .box(towerX, 21, 0, 13, 12, 13, 15, yellow)
    .box(towerX, 33, 0, 14.2, 1, 14.2, 15, white)
    .box(towerX, 34, 0, 10.5, 12.4, 10.5, 15, yellow)
    .box(towerX, 46.4, 0, 12, 0.9, 12, 15, white);
};

/** два яруса с окнами и часы на четыре стороны */
export const addTowerTiers = (builder: MeshBuilder, towerOrigin: number[]) => {
  for (let turn = 0; turn < 4; turn++) {
    builder.at(towerOrigin[0], -towerOrigin[1], baseYaw + turn * 90);
    for (const [halfWidth, y, tierHeight, windowRadius, windowHeight] of [
      [6.5, 21, 12, 1.25, 6.4],
      [5.25, 34, 12.4, 1.2, 7],
    ]) {
      for (const side of [1, -1]) {
        for (const x of [halfWidth - 0.6, halfWidth - 2]) {
          addWallSlab(builder, side * x, y, 0.95, tierHeight, halfWidth, halfWidth + 0.35, white);
          addCapital(builder, side * x, y + tierHeight - 1.3, halfWidth + 0.1, 0.44, 1.3, 15, white, 1);
        }
      }
      addWindow(builder, 0, y + 2.4, windowRadius * 2, windowHeight, halfWidth, {
        r: windowRadius,
        frameColor: white,
        uv: [3, 6],
        frameWidth: 0.45,
        segments: 10,
      });
      addWingedOrnament(builder, 0, y + windowHeight + 3.35, halfWidth + 0.2, 1.1, white);
      addWallSlab(builder, 0, y + tierHeight - 0.05, halfWidth * 2 + 0.9, 0.3, halfWidth, halfWidth + 0.75, white);
      if (y > 30) {
        for (const side of [1, -1]) {
          addUrn(builder, side * (halfWidth + 0.75), y, halfWidth + 0.75, 1.15, white);
        }
      }
      addPediment(builder, 0, y + windowHeight + 3.1, 4.6, 1, halfWidth, halfWidth + 0.45, white, 1);
      addBalustrade(builder, -1.6, 1.6, y + 1.1, halfWidth + 0.35, white, 1.1, 0.5);
    }
    addClockFace(builder, 0, 50.4, 5.9, 1.5);
    builder.lathe(
      0,
      48.2,
      5.1,
      [
        [2, 0],
        [2, 4.2],
        [1.2, 5],
      ],
      11,
      gildedColor,
      {
        segments: 12,
      },
    );
  }
};

/** восьмигранная главка, шпиль и ангел */
export const addSpire = (builder: MeshBuilder) => {
  builder.at(37.1, 1240.9, baseYaw);
  const octagonOptions = {
    segments: 8,
    flat: 1,
    startAngle: Math.PI / 8,
  };
  builder
    .lathe(
      towerX,
      47.3,
      0,
      [
        [6.2, 0],
        [6.4, 1.8],
        [5.4, 4.6],
        [3.8, 6.8],
        [3.3, 8.4],
      ],
      11,
      gildedColor,
      octagonOptions,
    )
    .lathe(
      towerX,
      55.6,
      0,
      [
        [3.2, 0],
        [3.2, 5.6],
        [3.8, 5.9],
        [3.6, 6.6],
      ],
      15,
      white,
      octagonOptions,
    )
    .lathe(
      towerX,
      62,
      0,
      [
        [3.5, 0],
        [3, 2],
        [2.1, 3.4],
        [1.9, 3.8],
      ],
      11,
      gildedColor,
      octagonOptions,
    )
    .lathe(
      towerX,
      65.6,
      0,
      [
        [1.9, 0],
        [1.9, 3],
        [2.3, 3.3],
      ],
      15,
      white,
      octagonOptions,
    )
    .lathe(
      towerX,
      68.8,
      0,
      [
        [2.2, 0],
        [1.5, 1.6],
        [1.2, 3],
        [0.22, 43],
        [0.12, 45.6],
      ],
      11,
      gildedColor,
      octagonOptions,
    );
  for (let i = 0; i < 8; i++) {
    const angle = i * 0.7854;
    builder.lathe(
      towerX,
      56.8,
      0,
      [
        [3.24, 0],
        [3.24, 3.4],
      ],
      18,
      shopGlass,
      {
        segments: 1,
        startAngle: angle - 0.17,
        arc: 0.34,
      },
    );
    builder.lathe(
      towerX,
      66,
      0,
      [
        [1.94, 0],
        [1.94, 2.1],
      ],
      18,
      shopGlass,
      {
        segments: 1,
        startAngle: angle - 0.15,
        arc: 0.3,
      },
    );
  }
  builder
    .ball(towerX, 115, 0, 0.8, 0.8, 0.8, 11, gildedColor)
    .man(towerX, 115.8, 0, 2, 11, gildedColor, {
      wing: 1,
    })
    .cross(towerX, 116.4, 0, 3.4);
};
