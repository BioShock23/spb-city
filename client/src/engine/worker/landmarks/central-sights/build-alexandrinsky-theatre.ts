import { addBalustrade, addColumn, addWindow, archOutline } from '../facade-kit/kit.ts';
import { addRoofStatue } from '../facade-kit/build-winter-palace-facades.ts';
import { buildFacade } from '../facade-kit/build-facade.ts';
import { alignToEdge } from '../famous-buildings/kit.ts';
import { addFlatPolygon, addMedallion, addWallSlab } from '../../../shared/geometry/relief-primitives.ts';
import { shopGlass } from './kit.ts';
import { addColumnShaft } from '../../../shared/landmarks/statues.ts';
import type { MeshBuilder } from '../../../shared/geometry/mesh-builder.ts';
import type { QuadCorners } from '../../tiles/tile-geometry.ts';

const colonnadeStone = [222, 218, 206];

/** вероятно Александринский театр: лоджия из шести колонн */
export function buildAlexandrinskyTheatre(builder: MeshBuilder) {
  const yellow = [224, 178, 96];
  const outline = [
    [1124.6, -766.2],
    [1119.6, -787.6],
    [1113, -786],
    [1105.6, -817.4],
    [1112, -818.8],
    [1106.8, -841],
    [1148.2, -851],
    [1153.6, -828.8],
    [1160.2, -830.4],
    [1167.6, -799],
    [1161, -797.4],
    [1166.2, -776.2],
  ];
  buildFacade(builder, outline, {
    wallHeight: 21,
    depth: 0.25,
    wallColor: yellow,
    w: colonnadeStone,
    bayWidth: 4.1,
    uv: [3, 5],
    plinth: [0.9, [170, 164, 154]],
    floorRows: [
      [1.3, 1.5, 2.9, 0, 'k'],
      [7.2, 1.6, 3.8, 0.8],
      [13.4, 1.3, 1.7],
    ],
    belt: [
      [5.5, 0.45, 0.2],
      [17.4, 0.5, 0.12],
      [19.6, 0.5, 0.5],
      [20.1, 0.9, 0.95],
    ],
  });
  const frontLength = alignToEdge(builder, outline[11], outline[0]);
  addWallSlab(builder, 0, 0, frontLength, 0.9, 0, 4.4, [170, 164, 154], 2);
  addWallSlab(builder, 0, 0.9, frontLength, 4.6, 0, 4.2, yellow);
  for (let i = 1; i < 6; i++) {
    addWallSlab(builder, 0, 0.9 + i * 0.77, frontLength + 0.02, 0.07, 4.1, 4.23, [196, 152, 78], 15, 1);
  }
  addWallSlab(builder, 0, 5.5, frontLength + 0.5, 0.45, 0, 4.5, colonnadeStone);
  for (const x of [-17.6, -8.1, 0, 8.1, 17.6]) {
    addFlatPolygon(builder, archOutline(x, 0.2, 2.1, 3.9), 4.36, colonnadeStone);
    addFlatPolygon(builder, archOutline(x, 0.2, 1.5, 3.5), 4.4, [150, 96, 44]);
    addFlatPolygon(builder, archOutline(x, 2.8, 1.4, 0.9), 4.43, shopGlass, 18, [3, 2]);
    addMedallion(builder, x, 4.75, 4.3, 0.35, 0.45, colonnadeStone, 0.25, 7);
  }
  addWallSlab(builder, 0, 5.95, 27.8, 12, 0, 0.1, yellow);
  for (let i = -3; i <= 3; i++) {
    addWindow(builder, i * 4, 6.3, 1.5, 3.6, 0.1, {
      r: 0.75,
      frameColor: colonnadeStone,
      uv: [2, 4],
    });
    addWindow(builder, i * 4, 12.6, 1.2, 1.5, 0.1, {
      frameColor: colonnadeStone,
      uv: [2, 2],
    });
    if (i < 3) {
      addWallSlab(builder, i * 4 + 2, 5.95, 0.8, 9.6, 0.1, 0.3, colonnadeStone);
    }
  }
  addWallSlab(builder, 0, 15.6, 27.8, 1.3, 0.1, 0.26, [206, 202, 190]);
  for (const side of [1, -1]) {
    const x = side * 17.6;
    addWallSlab(builder, x, 5.95, 7.4, 12.5, 0, 4.2, yellow);
    addFlatPolygon(builder, archOutline(x, 7.2, 2.7, 5.4, 1.35), 4.25, colonnadeStone);
    addFlatPolygon(builder, archOutline(x, 7.4, 2.3, 5, 1.15), 4.28, [186, 182, 172]);
    addRoofStatue(builder, x, 7.4, 4.6, 2.6, colonnadeStone, side > 0);
    addWallSlab(builder, x, 15.6, 7.5, 1.7, 4.2, 4.34, colonnadeStone, 15, 1);
    for (let i = -1; i <= 1; i++) {
      addMedallion(builder, x + i * 2.3, 16.4, 4.34, 0.8, 0.6, [196, 192, 180], 0.2, 14);
    }
    addWallSlab(builder, x, 21.4, 7.2, 2.1, 0, 3.6, yellow);
    addWallSlab(builder, x, 23.5, 7.8, 0.35, 0, 4, colonnadeStone);
  }
  for (let i = 0; i < 6; i++) {
    addColumnShaft(builder, (i - 2.5) * 4.06, 5.95, 3.3, 0.66, 11.6, 15, colonnadeStone, {
      isFluted: 1,
    });
  }
  for (const side of [1, -1]) {
    addColumn(builder, side * 13.4, 5.95, 3.1, 0.6, 11.6, colonnadeStone, colonnadeStone, 8);
  }
  for (let i = -3; i <= 3; i++) {
    addBalustrade(builder, i * 4.06 - 1.35, i * 4.06 + 1.35, 5.95, 3.5, colonnadeStone, 1, 0.5);
  }
  addWallSlab(builder, 0, 17.55, 28, 0.95, 0, 4.1, colonnadeStone);
  addWallSlab(builder, 0, 18.5, frontLength + 0.2, 1.1, 0, 4.3, yellow);
  addWallSlab(builder, 0, 19.6, frontLength + 1, 0.5, 0, 4.8, colonnadeStone);
  for (let i = 0; i < 54; i++) {
    addWallSlab(builder, (i - 26.5) * 0.82, 20.1, 0.4, 0.4, 4.3, 5.5, colonnadeStone, 15, 3);
  }
  addWallSlab(builder, 0, 20.5, frontLength + 3, 0.7, 0, 6, colonnadeStone);
  addWallSlab(builder, 0, 21.2, frontLength + 3.2, 0.16, 0, 6.1, [70, 92, 84], 17);
  addWallSlab(builder, 0, 21.4, 28, 1.9, 0, 3.2, yellow);
  addWallSlab(builder, 0, 23.3, 28.6, 0.3, 0, 3.5, colonnadeStone);
  addWallSlab(builder, 0, 21.4, 14.4, 2.8, 0, 3.6, yellow);
  addWallSlab(builder, 0, 24.2, 15.2, 0.35, 0, 4, colonnadeStone);
  addMedallion(builder, 0, 22.8, 3.6, 1.15, 1.15, colonnadeStone, 0.12, 14);
  addMedallion(builder, 0, 22.8, 3.7, 0.7, 0.75, [204, 166, 96], 0.16, 10);
  for (const side of [1, -1]) {
    addRoofStatue(builder, side * 3.4, 21.5, 3.8, 1.5, colonnadeStone, side > 0);
    const vertex = (vx: number, vy: number) => builder.addVertex(vx, vy, 3.72, 0, 0, 1, 15, colonnadeStone, vx, vy);
    const quad: QuadCorners = [vertex(side * 3.6, 22.6), vertex(side * 6.6, 22.2), vertex(side * 6.2, 23.7), vertex(side * 3.7, 23.4)];
    if (side > 0) {
      builder.addQuad(...quad);
    } else {
      builder.addQuad(quad[1], quad[0], quad[3], quad[2]);
    }
  }
  builder
    .box(0, 21, -9.5, 28, 6.2, 16, 15, yellow)
    .box(0, 27.2, -9.5, 29, 0.5, 17, 15, colonnadeStone)
    .box(0, 27.7, -9.5, 30.6, 0.6, 18.6, 15, colonnadeStone)
    .box(0, 28.3, -9.5, 28, 0.4, 16, 15, yellow);
  addBalustrade(builder, -13.8, 13.8, 28.7, -1.8, colonnadeStone, 1.1, 0.7);
  for (let i = 0; i < 8; i++) {
    addWallSlab(builder, (i - 3.5) * 4, 28.7, 0.8, 1.2, -2.2, -1.4, yellow);
  }
  addWallSlab(builder, 0, 25, 28.1, 0.3, -1.5, -1.38, colonnadeStone);
  builder.solid(0, 2, frontLength, 4.4);
  return builder;
}
