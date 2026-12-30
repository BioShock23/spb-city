import { addBalustrade, addPediment, addWindow, archOutline } from '../facade-kit/kit.ts';
import { buildFacade } from '../facade-kit/build-facade.ts';
import { addFlatRoof, alignToEdge, darkGlass } from './kit.ts';
import { addFlatPolygon, addWallSlab } from '../../../shared/geometry/relief-primitives.ts';
import type { MeshBuilder } from '../../../shared/geometry/mesh-builder.ts';

/** дворец с портиком, по координатам Аничков, не подтверждено */
export function buildAnichkovPalace(builder: MeshBuilder) {
  const wallColor = [232, 206, 164];
  const white = [238, 234, 224];
  const outline = [
    [1307.8, -710.8],
    [1315, -712.6],
    [1313.4, -719],
    [1323.6, -721.6],
    [1325.2, -715],
    [1351.6, -721.6],
    [1354.6, -708.8],
    [1339.6, -705.2],
    [1344.4, -686],
    [1348.6, -668.6],
    [1353.8, -648],
    [1368.2, -651.6],
    [1371.4, -639],
    [1329, -628.4],
    [1325.8, -641.2],
    [1331.8, -642.6],
    [1317.6, -699.6],
    [1311, -698],
  ];
  const wallHeight = 15.6;
  buildFacade(builder, [...outline, outline[0]], {
    wallHeight,
    depth: 0.3,
    wallColor,
    w: white,
    startMargin: 0.9,
    endMargin: 0.9,
    bayWidth: 3.1,
    uv: [2, 3],
    windowFrameWidth: 0.26,
    plinth: [0.35, [150, 142, 134]],
    floorRows: [
      [0.7, 1.3, 0.8, 0, 's'],
      [2.7, 1.35, 2.3],
      [7.2, 1.45, 2.9, 0, 'b'],
      [11.6, 1.3, 1.7],
    ],
    belt: [
      [1.9, 0.2, 0.15],
      [5.9, 0.35, 0.3],
      [10.8, 0.22, 0.18],
      [13.9, 0.3, 0.25],
      [14.7, 0.4, 0.8],
      [15.1, 0.3, 0.95],
    ],
  });
  addFlatRoof(builder, outline, wallHeight, 3, [136, 140, 140]);
  for (let i = 0; i < outline.length; i++) {
    const wallLength = alignToEdge(builder, outline[i], outline[(i + 1) % outline.length]);
    if (!(wallLength < 9)) {
      addBalustrade(builder, -wallLength / 2, wallLength / 2, wallHeight, 0.1, white, 1.1, 0.6);
      builder.solid(0, -4, wallLength, 8);
    }
  }
  alignToEdge(builder, [1344.4, -686], [1348.6, -668.6], 5.6);
  const roofRed = [122, 62, 46];
  builder
    .box(0, 0, -3, 17, 7.3, 11, 15, wallColor)
    .box(0, 7.3, -3, 17.8, 0.5, 11.8, 15, white)
    .box(0, 7.8, -3, 18.6, 0.35, 12.6, 15, white)
    .box(0, 8.1, -3, 16.2, 6, 10.4, 15, wallColor)
    .box(0, 14, -3, 17.2, 0.7, 11.4, 15, white)
    .box(0, 14.7, -3, 18.2, 0.35, 12.4, 15, white)
    .box(0, 15, -3, 16.4, 0.3, 10.6, 3, [136, 140, 140]);
  for (const x of [-7.6, -2.6, 2.6, 7.6]) {
    builder.col(x, 0.3, 3.3, 0.62, 7, 15, white);
  }
  for (let i = 0; i < 3; i++) {
    const x = (i - 1) * 5.1;
    addFlatPolygon(builder, archOutline(x, 0.4, 4, 6.3, 2, 8), 2.56, white);
    addFlatPolygon(builder, archOutline(x, 0.4, 3.3, 5.8, 1.65, 8), 2.6, darkGlass, 18, [4, 6]);
    addWindow(builder, x, 8.9, 3.4, 4.2, 2.2, {
      frameColor: white,
      uv: [3, 4],
      frameWidth: 0.25,
    });
    for (const side of [1, -1]) {
      addWallSlab(builder, x + side * 2.35, 8.3, 0.5, 5.7, 2.15, 2.45, white);
    }
  }
  addWallSlab(builder, 0, 0.4, 1.9, 2.9, 2.5, 2.75, [104, 70, 44]);
  for (const side of [1, -1]) {
    for (const z of [-6, -1]) {
      const unused = [];
      addFlatPolygon(builder, [], 0, white);
      builder.box(side * 8.55, 0.4, z, 0.12, 6, 2.6, 18, darkGlass).box(side * 8.16, 8.9, z, 0.12, 4.2, 2.8, 18, darkGlass);
    }
  }
  builder.box(0, wallHeight - 0.4, -10.6, 18, 2.6, 5, 15, wallColor).box(0, wallHeight + 2.2, -10.6, 18.8, 0.4, 5.8, 15, white);
  addFlatPolygon(
    builder,
    [
      [-8.6, wallHeight],
      [8.6, wallHeight],
      [0, wallHeight + 2.7],
    ],
    -7.9,
    wallColor,
  );
  addPediment(builder, 0, wallHeight, 18, 2.9, -8.2, -7.5, white);
  builder.solid(0, -1, 17, 14);
  return builder;
}
