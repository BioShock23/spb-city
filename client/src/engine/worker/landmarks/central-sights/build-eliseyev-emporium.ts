import { addFlatPolygon, addMedallion, addWallSlab } from '../../../shared/geometry/relief-primitives.ts';
import { vectorLength } from '../../../shared/math/vector-length.ts';
import { addRoofStatue } from '../facade-kit/build-winter-palace-facades.ts';
import { addWindow, archOutline } from '../facade-kit/kit.ts';
import { shopGlass } from './kit.ts';
import type { MeshBuilder } from '../../../shared/geometry/mesh-builder.ts';

const patinaBronze = [88, 106, 82];

/** стена с арочным проёмом и откосами */
const addArchedWall = (builder: MeshBuilder, x: number, wallWidth: number, wallHeight: number, archWidth: number, archTop: number, archRise: number, frontZ: number, depth: number, color: number[], material = 2) => {
  const vertex = (vx: number, vy: number, vz: number, normalX: number, normalY: number, normalZ: number) =>
    builder.addVertex(vx, vy, vz, normalX, normalY, normalZ, material, color, vx + vy * 0, vy);
  const outline = [[x + archWidth / 2, 0]];
  for (let i = 0; i <= 10; i++) {
    const angle = (i / 10) * Math.PI;
    outline.push([x + (Math.cos(angle) * archWidth) / 2, archTop - archRise + Math.sin(angle) * archRise]);
  }
  outline.push([x - archWidth / 2, 0]);
  for (const side of [1, -1]) {
    addWallSlab(
      builder,
      x + (side * (archWidth / 2 + wallWidth / 2)) / 2,
      0,
      (wallWidth - archWidth) / 2,
      wallHeight,
      frontZ - 0.01,
      frontZ,
      color,
      material,
      1,
    );
  }
  for (let i = 1; i < outline.length - 2; i++) {
    const [x0, y0] = outline[i];
    const [x1, y1] = outline[i + 1];
    builder.addQuad(
      vertex(x1, y1, frontZ, 0, 0, 1),
      vertex(x0, y0, frontZ, 0, 0, 1),
      vertex(x0, wallHeight, frontZ, 0, 0, 1),
      vertex(x1, wallHeight, frontZ, 0, 0, 1),
    );
  }
  for (let i = 0; i < outline.length - 1; i++) {
    const [x0, y0] = outline[i];
    const [x1, y1] = outline[i + 1];
    const edgeLength = vectorLength(x1 - x0, y1 - y0) || 1;
    const nx = -(y1 - y0) / edgeLength;
    const ny = (x1 - x0) / edgeLength;
    builder.addQuad(
      vertex(x0, y0, frontZ, nx, ny, 0),
      vertex(x1, y1, frontZ, nx, ny, 0),
      vertex(x1, y1, frontZ - depth, nx, ny, 0),
      vertex(x0, y0, frontZ - depth, nx, ny, 0),
    );
  }
};

/** похоже на Елисеевский: огромные арочные витрины, скульптуры */
export function buildEliseyevEmporium(builder: MeshBuilder) {
  const stoneColor = [134, 122, 114];
  const trimColor = [152, 136, 124];
  const baseYaw = -14;
  const placeAt = (dx: number, dz: number, turn: number) => {
    builder.at(1212.6, -542.4, baseYaw);
    const origin = builder.w(dx, dz);
    builder.at(origin[0], -origin[1], baseYaw + turn);
  };
  builder.at(1212.6, -542.4, baseYaw).box(10.3, 0, -13, 22.6, 21.4, 28, 15, stoneColor);
  const addFront = (frontWidth: number, bays: number[][]) => {
    for (const [x, pierSpan, archWidth, archTop, archRise] of bays) {
      addArchedWall(builder, x, pierSpan, 16.4, archWidth, archTop, archRise, 1.5, 1.4, stoneColor);
      addFlatPolygon(builder, archOutline(x, 0.5, archWidth, archTop - 0.5, archRise, 10), 0.12, shopGlass, 18, [archWidth * 0.8, 9]);
      const mullionCount = archWidth > 8 ? 8 : 3;
      for (let i = 1; i < mullionCount; i++) {
        const x2 = x - archWidth / 2 + (archWidth * i) / mullionCount;
        addWallSlab(
          builder,
          x2,
          0.5,
          0.16,
          archTop - 0.8 - archRise * (1 - Math.sqrt(1 - ((2 * (x2 - x)) / archWidth) ** 2)),
          0.1,
          0.34,
          patinaBronze,
          23,
          1,
        );
      }
      addWallSlab(builder, x, 6, archWidth, 0.5, 0.1, 1.7, patinaBronze, 23);
      addWallSlab(builder, x, 4.3, archWidth, 1.5, 0.1, 0.2, [126, 158, 178], 18, 1);
      addWallSlab(builder, x, 6.5, archWidth, 0.75, 1.5, 1.56, patinaBronze, 23, 3);
      for (const y of [2.6, 9.4, 12]) {
        addWallSlab(builder, x, y, archWidth - 0.1, 0.12, 0.1, 0.3, patinaBronze, 23, 1);
      }
      addMedallion(builder, x, archTop + 0.45, 1.55, archWidth > 8 ? 1 : 0.6, 0.6, patinaBronze, 0.4, 8);
    }
    addWallSlab(builder, 0, 0, frontWidth + 0.4, 0.9, 0, 1.65, [112, 96, 88], 2, 1);
    addWallSlab(builder, 0, 16.4, frontWidth + 3.2, 0.55, 0, 2.4, trimColor);
    for (let i = 0; i < frontWidth / 1.7; i++) {
      addWallSlab(builder, -frontWidth / 2 + 0.85 + i * 1.7, 15.7, 0.4, 0.7, 1.5, 2.2, [92, 66, 52]);
    }
    addWallSlab(builder, 0, 16.95, frontWidth + 3, 3.6, 0, 1.4, stoneColor, 2);
    for (const [x, bayWidth] of bays) {
      const windowCount = bayWidth > 8 ? 8 : 3;
      const spacing = (bayWidth - (bayWidth > 8 ? 6 : 1.6)) / windowCount;
      for (let i = 0; i < windowCount; i++) {
        addWindow(builder, x + (i - (windowCount - 1) / 2) * spacing, 17.5, spacing * 0.62, 2.3, 1.4, {
          uv: [1, 2],
          frameColor: trimColor,
          frameWidth: 0.14,
          depth: 0.1,
        });
      }
    }
    addWallSlab(builder, 0, 20.5, frontWidth + 4, 0.6, 0, 2.3, trimColor);
    addWallSlab(builder, 0, 21.1, frontWidth + 4.6, 0.3, 0, 2.7, trimColor);
    addWallSlab(builder, 0, 21.4, frontWidth + 2.6, 0.9, 0, 1.3, stoneColor);
    for (let i = 0; i < frontWidth / 1.5; i++) {
      addMedallion(builder, -frontWidth / 2 + 0.75 + i * 1.5, 22.6, 1.1, 0.8, 0.65, patinaBronze, 0.3, 7);
    }
  };
  placeAt(10.3, 1, 0);
  addFront(22.6, [[0, 22.6, 13, 14.6, 4.6]]);
  placeAt(-1, -13, -90);
  addFront(28, [
    [-9.3, 9.4, 5.4, 13.6, 0.9],
    [0, 9.2, 5.4, 13.6, 0.9],
    [9.3, 9.4, 5.4, 13.6, 0.9],
  ]);
  for (const [dx, dz, turn] of [
    [1.4, 1, 0],
    [19.2, 1, 0],
    [-1, -1.4, -90],
    [-1, -24.6, -90],
  ]) {
    placeAt(dx, dz, turn);
    addWallSlab(builder, 0, 5.4, 2.8, 1.1, 1.4, 3, trimColor, 2);
    addMedallion(builder, 0, 4.4, 1.6, 0.6, 1, patinaBronze, 0.5, 7);
    addRoofStatue(builder, 0, 6.5, 2.2, 2.7, patinaBronze, dx > 9);
    addRoofStatue(builder, 0.7, 6.5, 2.5, 1.5, patinaBronze, 1);
    addWallSlab(builder, 0, 11.6, 1, 3.6, 1.5, 1.62, [86, 70, 62], 15, 1);
  }
  builder.at(1212.6, -542.4, baseYaw);
  for (const [x, z] of [
    [-0.2, 0.4],
    [20.7, 0.4],
    [-0.2, -26],
    [20.7, -26],
  ]) {
    builder
      .box(x, 21.4, z, 3.6, 2.4, 3.6, 15, stoneColor)
      .box(x, 23.8, z, 3, 0.4, 3, 15, trimColor)
      .ball(x, 25.1, z, 1.25, 1, 1.25, 23, patinaBronze, 8)
      .lathe(
        x,
        25.8,
        z,
        [
          [0.7, 0],
          [0.5, 2.4],
          [0.8, 2.7],
          [0.6, 3.1],
        ],
        15,
        stoneColor,
        {
          segments: 6,
        },
      )
      .ball(x, 29.4, z, 0.62, 0.8, 0.62, 23, patinaBronze, 7);
  }
  {
    const roofColor = [116, 166, 112];
    const frontZ = -1.2;
    const backZ = -24.8;
    const fromX = 1.6;
    const toX = 19;
    const roofVertex = (vx: number, vy: number, vz: number, normalX: number, normalY: number, normalZ: number) =>
      builder.addVertex(vx, vy, vz, normalX, normalY, normalZ, 17, roofColor, vx, vz);
    builder.addQuad(
      roofVertex(fromX, 22, frontZ, 0, 0.6, 0.8),
      roofVertex(toX, 22, frontZ, 0, 0.6, 0.8),
      roofVertex(toX - 2, 25, frontZ - 2, 0, 0.6, 0.8),
      roofVertex(fromX + 2, 25, frontZ - 2, 0, 0.6, 0.8),
    );
    builder.addQuad(
      roofVertex(fromX, 22, backZ, -0.8, 0.6, 0),
      roofVertex(fromX, 22, frontZ, -0.8, 0.6, 0),
      roofVertex(fromX + 2, 25, frontZ - 2, -0.8, 0.6, 0),
      roofVertex(fromX + 2, 25, backZ + 2, -0.8, 0.6, 0),
    );
    builder.addQuad(
      roofVertex(toX, 22, frontZ, 0.8, 0.6, 0),
      roofVertex(toX, 22, backZ, 0.8, 0.6, 0),
      roofVertex(toX - 2, 25, backZ + 2, 0.8, 0.6, 0),
      roofVertex(toX - 2, 25, frontZ - 2, 0.8, 0.6, 0),
    );
    builder.addQuad(
      roofVertex(fromX + 2, 25, frontZ - 2, 0, 1, 0),
      roofVertex(toX - 2, 25, frontZ - 2, 0, 1, 0),
      roofVertex(toX - 2, 25, backZ + 2, 0, 1, 0),
      roofVertex(fromX + 2, 25, backZ + 2, 0, 1, 0),
    );
  }
  builder.at(1212.6, -542.4, baseYaw).solid(10.3, 1, 21.6, 2.6);
  return builder;
}
