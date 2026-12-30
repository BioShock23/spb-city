import { archOutline } from '../facade-kit/kit.ts';
import { buildFacade } from '../facade-kit/build-facade.ts';
import { addClockFace, alignToEdge, glassDark, ironBlack } from './kit.ts';
import { DEG_PAGE_AND_WORKER, addFlatPolygon, addMedallion, addWallSlab } from '../../../shared/geometry/relief-primitives.ts';
import type { MeshBuilder } from '../../../shared/geometry/mesh-builder.ts';
import type { FacadeSpec } from '../facade-kit/build-facade.ts';

/** Витебский вокзал: окно, купол, часовая башня */
export function buildVitebskyStation(builder: MeshBuilder) {
  const wallColor = [212, 203, 180];
  const trimColor = [206, 186, 158];
  const roofGreen = [120, 146, 142];
  const domeGreen = [164, 186, 182];
  const plinthColor = [120, 84, 76];
  const facadeSpec = {
    wallHeight: 15,
    depth: 0.35,
    wallColor,
    w: [222, 214, 194],
    bayWidth: 3.2,
    uv: [3, 6],
    windowFrameWidth: 0.2,
    plinth: [1.2, plinthColor],
    floorRows: [
      [1.6, 1.5, 3.1, 0, 'k'],
      [6.8, 1.5, 5.2, 0.6],
    ],
    belt: [
      [5.4, 0.5, 0.2],
      [12.9, 0.35, 0.14],
      [13.7, 0.4, 0.6],
      [14.1, 0.8, 1.1, roofGreen],
    ],
  } satisfies FacadeSpec;
  const rightWingLine = [
    [748.4, -2083.6],
    [744.2, -2086.8],
    [742, -2083.8],
    [736, -2088.4],
    [738.4, -2091.4],
    [733.8, -2094.8],
    [736, -2097.4],
    [711.8, -2116.6],
  ];
  const leftWingLine = [
    [694.6, -2128.2],
    [690.4, -2131.4],
    [691, -2132.2],
    [687.8, -2135.8],
    [685.6, -2140],
    [685.2, -2143.6],
    [685.4, -2147.4],
    [686.4, -2151.2],
    [688.4, -2155],
  ];
  const frontLine = [
    [686.8, -2156.2],
    [691.6, -2162.4],
    [692.6, -2161.6],
    [701, -2172.2],
    [700, -2173.2],
    [704.6, -2179],
    [709.4, -2175.4],
    [713.6, -2181.2],
    [711.8, -2182.8],
    [714.4, -2186],
    [716.2, -2184.6],
    [718.4, -2187.4],
    [724.4, -2182.6],
    [723.4, -2181.2],
    [732.8, -2173.8],
    [734.2, -2175.4],
    [742.4, -2169],
  ];
  buildFacade(builder, rightWingLine, facadeSpec);
  buildFacade(builder, leftWingLine.slice(2), {
    ...facadeSpec,
    cols: [0.8, 23.6, 6.2, 7.4, 0.34, 1.9],
  });
  buildFacade(builder, leftWingLine.slice(0, 2), {
    ...facadeSpec,
    floorRows: [],
  });
  buildFacade(builder, frontLine, facadeSpec);
  {
    const sideWing = buildFacade(builder, rightWingLine.slice(6), {
      wallHeight: 16.2,
      depth: 0.2,
      wallColor,
      floorRows: [],
    });
    for (let i = 0; i < 12; i++) {
      sideWing.go(1.4 + i * 2.55);
      builder.box(0, 15, 0.2, 0.9, 1.9, 0.7, 15, wallColor);
    }
  }
  const frontWidth = alignToEdge(builder, [707.2, -2110.6], [690.8, -2123.2]);
  builder
    .box(0, 0, -7, frontWidth, 19.6, 14.6, 15, wallColor)
    .box(0, 0, -7, frontWidth + 0.4, 1.2, 15, 2, plinthColor)
    .box(0, 19.6, -7, frontWidth + 1.6, 0.5, 16.2, 15, facadeSpec.w)
    .box(0, 20.1, -7, frontWidth + 2.4, 0.7, 17, 3, roofGreen)
    .box(0, 20.8, -7, frontWidth - 0.6, 2.6, 13.6, 15, wallColor);
  addWallSlab(builder, 0, 1.2, frontWidth, 4.4, 0.3, 0.5, trimColor, 15, 1);
  addWallSlab(builder, 0, 5.6, frontWidth + 0.4, 0.6, 0.3, 0.8, facadeSpec.w);
  addFlatPolygon(builder, archOutline(0, 6.8, 12, 11.6, 6, 14), 0.62, facadeSpec.w);
  addFlatPolygon(builder, archOutline(0, 7, 10.4, 10.6, 5.2, 14), 0.68, glassDark, 18, [9, 9]);
  for (const x of [-3.5, -1.75, 0, 1.75, 3.5]) {
    addWallSlab(builder, x, 7, 0.16, 10.6 - (5.2 - Math.sqrt(5.2 ** 2 - x * x)), 0.66, 0.86, [96, 100, 96], 17, 1);
  }
  addWallSlab(builder, 0, 12.2, 10.4, 0.22, 0.66, 0.88, [96, 100, 96], 17, 1);
  addMedallion(builder, 0, 18.2, 0.7, 1.3, 0.8, facadeSpec.w, 0.4, 8);
  for (const side of [1, -1]) {
    addWallSlab(builder, side * 8.3, 1.2, 3.6, 18.4, 0.3, 1.3, wallColor);
    addWallSlab(builder, side * 8.3, 5.6, 3.9, 0.6, 1.2, 1.7, facadeSpec.w);
    for (const x of [7.2, 9.4]) {
      addWallSlab(builder, side * x, 14.4, 0.8, 4, 1.3, 1.6, facadeSpec.w);
    }
    addMedallion(builder, side * 8.3, 15.4, 1.3, 0.9, 1.7, [196, 186, 160], 0.4, 8);
    addWallSlab(builder, side * 8.3, 20.1, 4, 0.9, 0.3, 2, facadeSpec.w);
    builder
      .box(side * 8.3, 20.8, -0.6, 3.8, 4.6, 3.6, 15, wallColor)
      .box(side * 8.3, 25.4, -0.6, 4.4, 0.5, 4.2, 15, facadeSpec.w)
      .box(side * 8.3, 25.9, -0.6, 2.2, 0.9, 2.2, 15, wallColor);
    addMedallion(builder, side * 8.3, 23, 1.2, 1, 1.5, facadeSpec.w, 0.35, 8);
  }
  for (let i = 0; i < 8; i++) {
    const x = (i - 3.5) * 1.65;
    builder.box(x, 20.8, -0.3, 0.9, 3.2, 1.2, 15, wallColor);
    addFlatPolygon(
      builder,
      [
        [x + 0.5, 21.3],
        [x + 1.15, 21.3],
        [x + 1.15, 22.9],
        [x + 0.5, 22.9],
      ],
      -0.18,
      [150, 130, 86],
    );
  }
  addWallSlab(builder, 0, 23.4, 13, 0.4, -0.9, 0.5, facadeSpec.w);
  for (const doorX of [-4, 0, 4]) {
    for (let i = 0; i < 8; i++) {
      const fromAngle = (i / 8) * Math.PI;
      const toAngle = ((i + 1) / 8) * Math.PI;
      const canopyVertex = (angle: number, z: number, up: number) =>
        builder.addVertex(
          doorX + Math.cos(angle) * 2,
          4.1 + Math.sin(angle) * 0.9,
          z,
          Math.cos(angle) * up,
          up,
          0,
          17,
          ironBlack,
          z,
          angle,
        );
      builder.addQuad(
        canopyVertex(fromAngle, 4, 1),
        canopyVertex(fromAngle, 0.5, 1),
        canopyVertex(toAngle, 0.5, 1),
        canopyVertex(toAngle, 4, 1),
      );
      builder.addQuad(
        canopyVertex(toAngle, 4, -1),
        canopyVertex(toAngle, 0.5, -1),
        canopyVertex(fromAngle, 0.5, -1),
        canopyVertex(fromAngle, 4, -1),
      );
    }
    addFlatPolygon(builder, archOutline(doorX, 3.9, 4, 1.05, 1, 6), 4.02, ironBlack, 17);
    addFlatPolygon(builder, archOutline(doorX, 1.2, 2.8, 2.6), 0.54, [74, 52, 40]);
    addFlatPolygon(builder, archOutline(doorX, 1.6, 2.3, 2), 0.6, glassDark, 18, [2, 2]);
    for (const side of [1, -1]) {
      builder.bar(doorX + side * 1.95, 4, 3.9, doorX + side * 1.95, 1.2, 3.7, 0.07, 17, ironBlack);
    }
  }
  alignToEdge(builder, [707.2, -2110.6], [690.8, -2123.2], -20);
  builder.box(0, 14, 0, 25, 7.6, 24, 15, wallColor).box(0, 21.6, 0, 26.4, 0.6, 25.4, 15, facadeSpec.w);
  for (const side of [0, 1, 2, 3]) {
    for (let i = 0; i < 5; i++) {
      const x = (i - 2) * 4.4;
      if (side & 1) {
        builder.box((side - 2) * 12.45, 17, x, 0.3, 2.6, 3.2, 18, glassDark);
      } else {
        builder.box(x, 17, (side - 1) * 12, 3.2, 2.6, 0.3, 18, glassDark);
      }
    }
  }
  {
    const domeProfile = [];
    for (let i = 0; i <= 8; i++) {
      const angle = (i / 8) * 1.1;
      domeProfile.push([Math.cos(angle) * 14.6, Math.sin(angle) * 12.6]);
    }
    builder
      .lathe(
        0,
        22.2,
        0,
        [
          [15.2, 0],
          [15.2, 1],
          [14.6, 1.2],
        ],
        15,
        domeGreen,
        {
          segments: 32,
        },
      )
      .lathe(0, 23.4, 0, domeProfile, 3, roofGreen, {
        segments: 32,
      });
    for (let i = 0; i < 16; i++) {
      const angle = (i / 16) * 6.2832;
      for (let k = 0; k < 8; k++) {
        builder.bar(
          Math.cos(angle) * domeProfile[k][0],
          23.45 + domeProfile[k][1],
          Math.sin(angle) * domeProfile[k][0],
          Math.cos(angle) * domeProfile[k + 1][0],
          23.45 + domeProfile[k + 1][1],
          Math.sin(angle) * domeProfile[k + 1][0],
          0.22,
          17,
          domeGreen,
        );
      }
    }
    const domeTop = domeProfile[8];
    builder.lathe(
      0,
      23.4 + domeTop[1],
      0,
      [
        [domeTop[0] + 0.5, 0],
        [domeTop[0] + 0.5, 0.7],
        [0.1, 0.9],
      ],
      15,
      domeGreen,
      {
        segments: 24,
      },
    );
    for (let i = 0; i < 8; i++) {
      const angle = i * 0.7854;
      builder.box(Math.cos(angle) * domeTop[0], 24 + domeTop[1], Math.sin(angle) * domeTop[0], 1.7, 1.2, 1.7, 17, domeGreen);
    }
    builder
      .lathe(
        0,
        24 + domeTop[1],
        0,
        [
          [1.2, 0],
          [0.6, 1.4],
          [0.2, 2.2],
          [0.1, 7.4],
        ],
        17,
        ironBlack,
        {
          segments: 8,
        },
      )
      .ball(0, 28 + domeTop[1], 0, 0.45, 0.45, 0.45, 17, ironBlack, 8);
  }
  builder.solid(0, 20, frontWidth, 1);
  alignToEdge(builder, [742, -2083.8], [736, -2088.4], -3.7);
  builder
    .box(0, 15, 0, 7.4, 12.6, 7.4, 15, wallColor)
    .box(0, 17.6, 0, 7.9, 0.5, 7.9, 15, facadeSpec.w)
    .box(0, 27.6, 0, 8.6, 0.5, 8.6, 15, facadeSpec.w)
    .box(0, 28.1, 0, 9.6, 0.5, 9.6, 3, roofGreen);
  const [unusedA, , unusedB] = [0, 0, 0];
  const unusedOrigin = [(builder as { x?: number }).x, (builder as { y?: number }).y];
  for (let i = 0; i < 4; i++) {
    alignToEdge(builder, [742, -2083.8], [736, -2088.4], -3.7);
    const point = builder.w(0, 0);
    builder.at(point[0], -point[1], Math.atan2(-4.6, -6) / DEG_PAGE_AND_WORKER + i * 90);
    addClockFace(builder, 0, 23.6, 3.76, 1.35);
    addWallSlab(builder, 0, 20.2, 3, 1.2, 3.7, 3.9, facadeSpec.w);
    for (const side of [1, -1]) {
      addWallSlab(builder, side * 3.2, 18.1, 1.1, 9.5, 3.7, 4, facadeSpec.w);
      addMedallion(builder, side * 3.2, 19.4, 4, 0.45, 1, wallColor, 0.2, 7);
    }
  }
  alignToEdge(builder, [742, -2083.8], [736, -2088.4], -3.7);
  builder.lathe(
    0,
    28.6,
    0,
    [
      [4.6, 0],
      [4.5, 1.2],
      [4, 2.8],
      [2.8, 4.2],
      [1.6, 4.7],
      [1.6, 5.4],
      [0.4, 5.6],
      [0.3, 7],
      [0.1, 13],
    ],
    3,
    domeGreen,
    {
      segments: 16,
    },
  );
  return builder;
}
