import { addColumn, addPediment, addWindow, archOutline } from '../facade-kit/kit.ts';
import { buildFacade } from '../facade-kit/build-facade.ts';
import { addClockFace, alignToEdge, glassDark, ironBlack } from './kit.ts';
import { DEG_PAGE_AND_WORKER, addFlatPolygon, addMedallion, addWallSlab } from '../../../shared/geometry/relief-primitives.ts';
import type { MeshBuilder } from '../../../shared/geometry/mesh-builder.ts';
import type { FacadeSpec } from '../facade-kit/build-facade.ts';
import type { AddSignText } from '../city-landmarks/add-city-landmarks/sign-text.ts';

/** Московский вокзал: аркады, башня с часами, вывеска */
export function buildMoscowStation(builder: MeshBuilder, addLettering: AddSignText) {
  const wallColor = [236, 204, 142];
  const white = [244, 240, 228];
  const roofGray = [92, 96, 100];
  const facadeStart = [2613.8, -975.4];
  const facadeEnd = [2545.2, -987.6];
  const facadeSpec = {
    depth: 0.5,
    wallColor,
    w: white,
    back: 10,
    roof: roofGray,
    uv: [3, 6],
    plinth: [0.9, [150, 132, 122]],
  } satisfies Partial<FacadeSpec>;
  buildFacade(builder, [facadeStart, facadeEnd], {
    ...facadeSpec,
    wallHeight: 16.4,
    bayWidth: 4.6,
    startMargin: 1.2,
    endMargin: 1.2,
    floorRows: [[1.3, 2.5, 5.6, 1.25]],
    belt: [
      [7.6, 0.4, 0.16],
      [8, 0.35, 0.6],
      [8.4, 0.9, 0.14],
      [13.9, 0.7, 0.12],
      [14.6, 0.4, 0.6],
      [15, 0.6, 1],
      [15.6, 0.9, 0.3],
    ],
  });
  const facadeLength = alignToEdge(builder, facadeStart, facadeEnd);
  const bayCount = Math.round((facadeLength - 2.4) / 4.6);
  const bayWidth = (facadeLength - 2.4) / bayCount;
  for (let i = 0; i <= bayCount; i++) {
    const x = -facadeLength / 2 + 1.2 + i * bayWidth;
    addColumn(builder, x, 0.9, 0.85, 0.36, 6.7, white, white, 8);
    addWallSlab(builder, x, 9.2, 0.9, 4.8, 0.5, 0.8, white);
    addWallSlab(builder, x, 13.9, 1.1, 1.1, 0.5, 1.1, white);
    if (i < bayCount) {
      const archX = x + bayWidth / 2;
      addFlatPolygon(builder, archOutline(archX, 9.8, 2.9, 3.3), 0.52, white);
      for (const side of [1, -1]) {
        addFlatPolygon(builder, archOutline(archX + side * 0.72, 10, 1, 2.9), 0.58, glassDark, 18, [2, 3]);
      }
      addMedallion(builder, archX, 8.85, 0.64, 0.5, 0.32, white, 0.2, 7);
    }
  }
  buildFacade(
    builder,
    [
      [2638.4, -978.6],
      [2626, -975.8],
      [2614, -977.4],
    ],
    {
      ...facadeSpec,
      back: 7,
      wallHeight: 12.6,
      bayWidth: 4,
      floorRows: [
        [1.4, 1.6, 3.4, 0.8],
        [7.4, 1.5, 2.8],
      ],
      belt: [
        [5.8, 0.4, 0.2],
        [11.2, 0.4, 0.3],
        [11.8, 0.7, 0.8],
      ],
    },
  );
  buildFacade(
    builder,
    [
      [2545.6, -990.2],
      [2534.4, -992],
      [2524.2, -1001.8],
      [2519.6, -1014.8],
    ],
    {
      ...facadeSpec,
      back: 7,
      wallHeight: 12.6,
      bayWidth: 4,
      floorRows: [
        [1.4, 1.6, 3.4, 0.8],
        [7.4, 1.5, 2.8],
      ],
      belt: [
        [5.8, 0.4, 0.2],
        [11.2, 0.4, 0.3],
        [11.8, 0.7, 0.8],
      ],
    },
  );
  alignToEdge(builder, facadeStart, facadeEnd, -3.6);
  const towerCenter = builder.w(0, 0);
  const facadeYaw = Math.atan2(facadeEnd[1] - facadeStart[1], facadeEnd[0] - facadeStart[0]) / DEG_PAGE_AND_WORKER;
  builder
    .box(0, 15.6, 0, 8.6, 4.8, 8.6, 15, wallColor)
    .box(0, 20.4, 0, 9.4, 0.5, 9.4, 15, white)
    .box(0, 20.9, 0, 7.2, 8.6, 7.2, 15, wallColor)
    .box(0, 29.5, 0, 8.2, 0.5, 8.2, 15, white)
    .box(0, 30, 0, 8.8, 0.35, 8.8, 3, roofGray);
  for (let face = 0; face < 4; face++) {
    builder.at(towerCenter[0], -towerCenter[1], facadeYaw + face * 90);
    for (const side of [1, -1]) {
      addWindow(builder, side * 1.2, 17, 1.1, 2.4, 4.3, {
        uv: [2, 3],
        frameColor: white,
        frameWidth: 0.2,
      });
      addWallSlab(builder, side * 3.2, 20.9, 0.8, 8.6, 3.6, 3.85, white);
      addWallSlab(builder, side * 3.7, 15.6, 0.9, 4.8, 4.3, 4.5, white);
    }
    addClockFace(builder, 0, 26, 3.66, 1.55);
    addPediment(builder, 0, 28.2, 4, 0.8, 3.6, 4.1, white, 1);
    addWindow(builder, 0, 21.7, 1.2, 1.9, 3.6, {
      uv: [2, 2],
      frameColor: white,
      frameWidth: 0.2,
    });
  }
  builder.at(towerCenter[0], -towerCenter[1], facadeYaw).lathe(
    0,
    30.3,
    0,
    [
      [5, 0],
      [4, 1.2],
      [1.2, 2.4],
      [0.5, 3],
      [0.1, 3.2],
      [0.08, 9.4],
    ],
    3,
    roofGray,
    {
      segments: 4,
      flat: 1,
      startAngle: Math.PI / 4,
    },
  );
  alignToEdge(builder, facadeStart, facadeEnd);
  for (const [text, textX] of [
    ['МОСКОВСКИЙ', -19.6],
    ['ВОКЗАЛ', 17],
  ] satisfies [text: string, textX: number][]) {
    const point = builder.w(textX, 0.6);
    const unusedAt = builder.at;
    builder.at(point[0], -point[1], facadeYaw);
    addLettering(text, 17.3, 0, 1.9, 2, 0.13, 19, [120, 170, 250]);
    const halfWidth = text.length;
    builder.bar(-halfWidth, 17.1, -0.1, halfWidth, 17.1, -0.1, 0.05, 23, ironBlack);
    for (let i = 0; i < 4; i++) {
      builder.bar((i - 1.5) * halfWidth * 0.62, 15.9, -0.1, (i - 1.5) * halfWidth * 0.62, 18.6, -0.1, 0.05, 23, ironBlack);
    }
    builder.bar(-halfWidth, 18.4, -0.1, halfWidth, 18.4, -0.1, 0.05, 23, ironBlack);
    alignToEdge(builder, facadeStart, facadeEnd);
  }
  return builder;
}
