import { addBalustrade, addPediment, archOutline } from '../facade-kit/kit.ts';
import { buildFacade } from '../facade-kit/build-facade.ts';
import { addFlatPolygon, addWallSlab } from '../../../shared/geometry/relief-primitives.ts';
import { addClockFace, alignToEdge, glassDark } from './kit.ts';
import type { MeshBuilder } from '../../../shared/geometry/mesh-builder.ts';
import type { FacadeSpec } from '../facade-kit/build-facade.ts';

/** Гостиный двор: аркады и портик с часами */
export function buildGostinyDvor(builder: MeshBuilder) {
  const wallYellow = [232, 196, 124];
  const shadeYellow = [198, 164, 104];
  const white = [226, 220, 204];
  const wallHeight = 13.5;
  const corners = [
    [1023.8, -556],
    [935.6, -533.8],
    [936, -532],
    [919.2, -527.4],
    [918.8, -529.6],
    [828.2, -506.8],
  ];
  const facadeSpec = {
    wallHeight,
    depth: 0.35,
    wallColor: wallYellow,
    w: white,
    uv: [3, 4],
  } satisfies FacadeSpec;
  const buildWing = (line: number[][]) => {
    const facade = buildFacade(builder, line, {
      ...facadeSpec,
      floorRows: [],
      plinth: [0.5, [158, 148, 138]],
      belt: [
        [6.1, 0.3, 0.12],
        [6.5, 0.35, 0.3],
        [11.9, 0.25, 0.12],
        [12.6, 0.35, 0.5],
        [12.95, 0.5, 0.8],
      ],
      hasBalustrade: 1,
    });
    const bayCount = Math.round((facade.totalLength - 2) / 4.7);
    const bayWidth = (facade.totalLength - 2) / bayCount;
    for (let i = 0; i < bayCount; i++) {
      facade.go(1 + (i + 0.5) * bayWidth);
      for (const [archY, archHeight] of [
        [0.2, 5.3],
        [6.95, 4.6],
      ]) {
        addFlatPolygon(builder, archOutline(0, archY, 3.3, archHeight, 1.5), 0.42, white);
        addFlatPolygon(builder, archOutline(0, archY, 2.9, archHeight - 0.2, 1.35), 0.46, shadeYellow);
        addFlatPolygon(builder, archOutline(0, archY + 0.1, 1.9, archHeight - 1.1, 0.9), 0.5, glassDark, 18, [2, 4]);
      }
      addBalustrade(builder, -1.4, 1.4, 6.95, 0.62, white, 0.95, 0.55);
      for (const side of [1, -1]) {
        addWallSlab(builder, side * (bayWidth / 2 - 0.36), 0.5, 0.42, 5.6, 0.35, 0.6, white, 15, 1);
        addWallSlab(builder, side * (bayWidth / 2 - 0.36), 6.9, 0.42, 5, 0.35, 0.6, white, 15, 1);
      }
    }
  };
  buildWing([corners[0], corners[1]]);
  buildWing([corners[4], corners[5]]);
  buildWing([
    [824.2, -507.8],
    [821.6, -509.8],
    [819.4, -512.8],
    [662.2, -753.6],
  ]);
  buildWing([
    [1031.2, -578.8],
    [1035.2, -574.6],
    [1038.2, -570.4],
    [1037.2, -564.6],
    [1029.6, -558.2],
  ]);
  buildWing([
    [755.6, -810.4],
    [1031.2, -578.8],
  ]);
  const porticoWidth = alignToEdge(builder, corners[2], corners[3]);
  builder.box(0, 0, -3, porticoWidth, 14.2, 6.4, 15, wallYellow).box(0, 0, 2.2, porticoWidth + 1, 0.6, 5, 2, [158, 148, 138]);
  for (const x of [-6.7, -2.4, 2.4, 6.7]) {
    builder.col(x, 0.6, 3.2, 0.72, 12.2, 15, white);
  }
  for (const [x, archWidth] of [
    [-4.5, 2.6],
    [0, 3],
    [4.5, 2.6],
  ]) {
    for (const [y, archHeight] of [
      [0.6, 5],
      [7, 4.8],
    ]) {
      addFlatPolygon(builder, archOutline(x, y, archWidth + 0.4, archHeight, archWidth / 2 + 0.2), 0.25, white);
      addFlatPolygon(builder, archOutline(x, y, archWidth, archHeight - 0.2, archWidth / 2), 0.3, shadeYellow);
      addFlatPolygon(builder, archOutline(x, y, archWidth - 0.9, archHeight - 1, archWidth / 2 - 0.5), 0.34, glassDark, 18, [2, 4]);
    }
  }
  builder.box(0, 12.8, 1.4, porticoWidth + 0.4, 1.6, 5.4, 15, white).box(0, 14.4, 1.2, porticoWidth + 1.6, 0.5, 6.8, 15, white);
  builder.addPediment(0, 14.9, 1.2, porticoWidth + 1.6, 3.4, 6.8, 15, wallYellow);
  addPediment(builder, 0, 14.9, porticoWidth + 1.8, 3.6, 4.5, 4.9, white);
  addFlatPolygon(
    builder,
    [
      [-6.6, 15.5],
      [6.6, 15.5],
      [0, 17.7],
    ],
    4.94,
    wallYellow,
  );
  addClockFace(builder, 0, 16.35, 4.97, 0.68);
  builder.solid(0, 1.5, porticoWidth, 4.6);
  return builder;
}
