import { ivoryWhite, spireGold } from './kit.ts';
import { addBalustrade, addColumn, addWindow } from '../facade-kit/kit.ts';
import { buildFacade } from '../facade-kit/build-facade.ts';
import { addWallSlab } from '../../../shared/geometry/relief-primitives.ts';
import { alignToEdge } from '../famous-buildings/kit.ts';
import { OCTAGON_LATHE } from '../../../shared/city/district-data.ts';
import type { MeshBuilder } from '../../../shared/geometry/mesh-builder.ts';
import type { FacadeSpec } from '../facade-kit/build-facade.ts';

/** Кунсткамера с многоярусной башней и армиллярной сферой */
export function addKunstkamera(mesh: MeshBuilder) {
  const facadeTeal = [88, 152, 152];
  const glassTeal = [140, 158, 154];
  const facadeStyle = {
    wallHeight: 11.5,
    depth: 0.3,
    wallColor: facadeTeal,
    w: ivoryWhite,
    bayWidth: 2.9,
    uv: [2, 4],
    windowFrameWidth: 0.26,
    plinth: [1, [164, 154, 146]],
    floorRows: [
      [1.7, 1.15, 2.4],
      [6.4, 1.15, 2.8],
    ],
    belt: [
      [5.3, 0.35, 0.16],
      [10.4, 0.4, 0.3],
      [10.8, 0.7, 0.7],
    ],
  } satisfies FacadeSpec;
  const addWing = (path: number[][], overrides = {}) => {
    const facade = buildFacade(mesh, path, {
      ...facadeStyle,
      ...overrides,
    });
    const bayCount = Math.round((facade.totalLength - 0.8) / 2.9);
    for (let i = 0; i <= bayCount; i++) {
      facade.go(0.4 + ((facade.totalLength - 0.8) * i) / bayCount);
      addWallSlab(mesh, 0, 1, 0.55, 9.4, 0.3, 0.5, ivoryWhite, 15, 1);
    }
  };
  addWing([
    [-668.8, 248.4],
    [-654.8, 235.2],
  ]);
  addWing([
    [-654.8, 235.2],
    [-629, 265.2],
  ]);
  addWing([
    [-619.2, 276.8],
    [-592.6, 307.6],
  ]);
  addWing([
    [-592.6, 307.6],
    [-604, 317.6],
  ]);
  {
    const centerWidth = alignToEdge(mesh, [-629, 265.2], [-619.2, 276.8]);
    mesh
      .box(0, 0, 0, centerWidth - 0.6, 11.5, 7, 15, ivoryWhite)
      .box(0, 0, 0, centerWidth - 0.4, 1, 7.3, 2, [164, 154, 146])
      .box(0, 10.6, 0, centerWidth + 0.6, 0.9, 8.2, 15, ivoryWhite)
      .box(0, 5.3, 0, centerWidth - 0.3, 0.35, 7.3, 15, ivoryWhite);
    for (let i = 0; i < 5; i++) {
      for (const [y, windowHeight, archRadius] of [
        [1.7, 2.4, 0],
        [6.2, 3.4, 0.6],
      ]) {
        addWindow(mesh, (i - 2) * 2.9, y, 1.2, windowHeight, 3.5, {
          r: archRadius,
          frameColor: facadeTeal,
          frameWidth: 0.28,
          uv: [2, 4],
        });
      }
    }
  }
  const towerTurn = 49.5;
  const towerX = -627.5;
  const towerZ = 275.5;
  mesh
    .at(towerX, towerZ, towerTurn)
    .box(0, 0, 0, 15, 12, 15, 15, ivoryWhite)
    .box(0, 11.4, 0, 16, 0.7, 16, 15, ivoryWhite)
    .box(0, 12.1, 0, 14, 4.4, 14, 15, facadeTeal)
    .box(0, 16.5, 0, 15, 0.5, 15, 15, ivoryWhite);
  for (let side = 0; side < 4; side++) {
    mesh.at(towerX, towerZ, towerTurn + side * 90);
    for (const x of [-6.6, -2.6, 2.6, 6.6]) {
      addWallSlab(mesh, x, 12.1, 0.8, 4.4, 7, 7.25, ivoryWhite, 15, 1);
    }
    for (const x of [-4.6, 0, 4.6]) {
      addWindow(mesh, x, 13, 1.5, 2.5, 7, {
        frameColor: ivoryWhite,
        frameWidth: 0.25,
        uv: [2, 3],
      });
    }
    addBalustrade(mesh, -7, 7, 17, 7.1, ivoryWhite, 1, 0.7);
  }
  mesh.at(towerX, towerZ, towerTurn);
  const addTowerTier = (baseY: number, radius: number, tierHeight: number, unusedA?: unknown, unusedB?: unknown) => {
    mesh.lathe(
      0,
      baseY,
      0,
      [
        [radius, 0],
        [radius, tierHeight],
        [radius + 0.7, tierHeight + 0.15],
        [radius + 0.7, tierHeight + 0.8],
        [radius, tierHeight + 0.9],
      ],
      15,
      ivoryWhite,
      OCTAGON_LATHE,
    );
    for (let i = 0; i < 8; i++) {
      mesh.at(towerX, towerZ, towerTurn + i * 45);
      const faceDistance = radius * Math.cos(Math.PI / 8);
      addWindow(mesh, 0, baseY + 1, radius * 0.32, tierHeight - 2.2, faceDistance, {
        r: radius * 0.16,
        frameColor: facadeTeal,
        frameWidth: 0.32,
        uv: [2, 5],
      });
      for (const side of [1, -1]) {
        addColumn(mesh, side * radius * 0.33, baseY + 0.2, faceDistance + 0.2, radius * 0.05, tierHeight - 0.4, ivoryWhite, ivoryWhite, 6);
      }
    }
    mesh.at(towerX, towerZ, towerTurn);
  };
  addTowerTier(17, 5.6, 8.4);
  mesh.lathe(
    0,
    26.2,
    0,
    [
      [6.2, 0],
      [6.2, 0.9],
    ],
    15,
    ivoryWhite,
    OCTAGON_LATHE,
  );
  addTowerTier(26.6, 3.6, 6.4);
  mesh.lathe(
    0,
    33.9,
    0,
    [
      [4.1, 0],
      [4, 1],
      [3.3, 2.6],
      [2.2, 3.8],
      [1.6, 4.2],
      [1.6, 5.8],
      [1.9, 6],
      [1, 7],
      [0.25, 7.6],
      [0.2, 9],
    ],
    3,
    [92, 78, 72],
    {
      segments: 16,
    },
  );
  mesh.ball(0, 43.8, 0, 0.35, 0.35, 0.35, 11, spireGold, 8).bar(0, 42.7, 0, 0, 44.8, 0, 0.05, 11, spireGold);
  for (let i = 0; i < 3; i++) {
    const ring = [];
    for (let j = 0; j <= 12; j++) {
      const angle = (j / 12) * 6.2832;
      const cosA = Math.cos(angle);
      const sinA = Math.sin(angle);
      ring.push(i == 0 ? [cosA, 43.8 + sinA, 0, 0.07, 0.07] : i == 1 ? [0, 43.8 + sinA, cosA, 0.07, 0.07] : [cosA, 43.8, sinA, 0.07, 0.07]);
    }
    mesh.tube(ring, 11, spireGold, {
      segments: 5,
      sub: 1,
    });
  }
  return mesh;
}
