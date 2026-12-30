import { buildFacade } from '../../facade-kit/build-facade.ts';
import { addMedallion, addWallSlab } from '../../../../shared/geometry/relief-primitives.ts';
import { darkGlass, gildingColor } from '../kit.ts';
import type { MeshBuilder } from '../../../../shared/geometry/mesh-builder.ts';
import type { FacadeSpec } from '../../facade-kit/build-facade.ts';
import type { QuadCorners } from '../../../tiles/tile-geometry.ts';
import type { Vec3 } from '../../../../shared/math/vec3.ts';

const yellowColor = [226, 196, 128];
const creamColor = [232, 226, 208];
const terracotta = [176, 96, 78];

/** четыре фасада с барельефами и рустованными углами */
const addFacades = (mesh: MeshBuilder) => {
  const corners = [
    [1117, 916.4],
    [1120.8, 900.8],
    [1145.8, 906.8],
    [1142, 922.6],
  ];
  const wallStyle = {
    wallHeight: 8.3,
    depth: 0.25,
    wallColor: yellowColor,
    w: creamColor,
    back: 6,
    uv: [3, 4],
    windowFrameWidth: 0.3,
    plinth: [0.6, [164, 150, 142]],
    floorRows: [
      [1.3, 1.35, 2],
      [5.2, 1.35, 2.1],
    ],
    belt: [
      [7.6, 0.25, 0.2],
      [7.9, 0.4, 0.55],
    ],
    bayWidth: 2.9,
  } satisfies FacadeSpec;
  for (let i = 0; i < 4; i++) {
    const wall = buildFacade(mesh, [corners[i], corners[(i + 1) % 4]], wallStyle);
    const bays = Math.round((wall.totalLength - 1) / 2.9);
    for (let i = 0; i < bays; i++) {
      wall.go(0.5 + ((i + 0.5) * (wall.totalLength - 1)) / bays);
      addWallSlab(mesh, 0, 3.95, 1.8, 0.75, 0.25, 0.38, terracotta, 15, 3);
      addMedallion(mesh, 0, 4.3, 0.38, 0.5, 0.22, creamColor, 0.06, 8);
    }
    for (const quoinX of [0.42, wall.totalLength - 0.42]) {
      wall.go(quoinX);
      for (let i = 0; i < 7; i++) {
        addWallSlab(mesh, 0, 0.6 + i, i % 2 ? 0.55 : 0.85, 0.9, 0.25, 0.36, i % 2 ? yellowColor : terracotta, 15, 3);
      }
    }
  }
};

/** вальмовая крыша с трубами и флюгером */
const addRoof = (mesh: MeshBuilder) => {
  const center = [1131.4, 911.6];
  mesh.at(center[0], center[1], 13.5);
  const roofGrey = [96, 102, 108];
  const halfWidth = 13.5;
  const halfDepth = 8.7;
  const eaveY = 8.3;
  const ridgeY = 13.6;
  const ridgeHalf = 6;
  const roofVertex = (x: number, y: number, z: number, normal: Vec3) => mesh.addVertex(x, y, z, ...normal, 3, roofGrey, x + z, y);
  const addRoofSlope = (corners: Vec3[], normal: Vec3) => mesh.addQuad(...(corners.map((point) => roofVertex(...point, normal)) as QuadCorners));
  addRoofSlope(
    [
      [-halfWidth, eaveY, halfDepth],
      [halfWidth, eaveY, halfDepth],
      [ridgeHalf, ridgeY, 0],
      [-ridgeHalf, ridgeY, 0],
    ],
    [0, 0.85, 0.5],
  );
  addRoofSlope(
    [
      [halfWidth, eaveY, -halfDepth],
      [-halfWidth, eaveY, -halfDepth],
      [-ridgeHalf, ridgeY, 0],
      [ridgeHalf, ridgeY, 0],
    ],
    [0, 0.85, -0.5],
  );
  addRoofSlope(
    [
      [halfWidth, eaveY, halfDepth],
      [halfWidth, eaveY, -halfDepth],
      [ridgeHalf, ridgeY, 0],
      [ridgeHalf, ridgeY, 0],
    ],
    [0.55, 0.8, 0],
  );
  addRoofSlope(
    [
      [-halfWidth, eaveY, -halfDepth],
      [-halfWidth, eaveY, halfDepth],
      [-ridgeHalf, ridgeY, 0],
      [-ridgeHalf, ridgeY, 0],
    ],
    [-0.55, 0.8, 0],
  );
  mesh.box(0, 8.1, 0, 2 * halfWidth, 0.2, 2 * halfDepth, 15, creamColor);
  for (const side of [1, -1]) {
    mesh.box(side * 3.4, 12.4, 0, 2.2, 2.4, 1, 15, creamColor).box(side * 3.4, 14.8, 0, 2.5, 0.25, 1.3, 15, creamColor);
  }
  mesh
    .box(0, 9.6, halfDepth - 2.6, 1.5, 1.5, 1.6, 15, creamColor)
    .box(0, 9.9, halfDepth - 1.78, 0.8, 0.9, 0.06, 18, darkGlass)
    .bar(0, 13.6, 0, 0, 17, 0, 0.06, 17, roofGrey)
    .box(0.5, 16, 0, 1, 0.5, 0.05, 11, gildingColor)
    .solid(0, 0, 25.6, 16);
};

/** Летний дворец Петра */
export const addSummerPalace = (mesh: MeshBuilder) => {
  addFacades(mesh);
  addRoof(mesh);
};
