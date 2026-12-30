import { addPediment, addWindow } from '../facade-kit/kit.ts';
import { buildFacade } from '../facade-kit/build-facade.ts';
import { bronzeDark } from './kit.ts';
import { addMedallion, addWallSlab } from '../../../shared/geometry/relief-primitives.ts';
import { addInscription } from '../../../shared/geometry/lettering.ts';
import type { MeshBuilder } from '../../../shared/geometry/mesh-builder.ts';
import type { FacadeSpec } from '../facade-kit/build-facade.ts';

/** универмаг ДЛТ: витражные арки и башня со шпилем */
export function addDltStore(mesh: MeshBuilder) {
  const stoneGrey = [186, 183, 175];
  const copperGreen = [88, 108, 100];
  const terracotta = [112, 74, 52];
  const wallDepth = 0.5;
  const facadeStyle = {
    wallHeight: 26,
    depth: wallDepth,
    wallColor: stoneGrey,
    w: stoneGrey,
    floorRows: [],
    plinth: [0.6, [96, 80, 76]],
    belt: [
      [5.2, 0.35, 0.25],
      [16.3, 0.35, 0.3],
      [23.6, 0.4, 0.7],
      [25.6, 0.4, 0.35],
    ],
  } satisfies FacadeSpec;
  const addWideBay = (x: number) => {
    addWindow(mesh, x, 0.7, 7.4, 4.1, wallDepth, {
      frameColor: bronzeDark,
      frameWidth: 0.2,
      uv: [4, 2],
    });
    addWindow(mesh, x, 6, 7.4, 9.8, wallDepth, {
      r: 1.1,
      frameColor: copperGreen,
      frameWidth: 0.35,
      uv: [6, 6],
    });
    addWallSlab(mesh, x, 10.7, 7.4, 0.6, wallDepth, wallDepth + 0.3, copperGreen);
    for (let i = -2; i <= 2; i++) {
      addWindow(mesh, x + i * 1.6, 17.3, 0.95, 5.6, wallDepth, {
        frameColor: copperGreen,
        frameWidth: 0.1,
        uv: [1, 4],
      });
    }
    for (let i = 0; i < 4; i++) {
      const pierX = x - 2.4 + i * 1.6;
      addWallSlab(mesh, pierX, 17, 0.6, 4.6, wallDepth, wallDepth + 0.35, stoneGrey);
      addWallSlab(mesh, pierX, 21.6, 0.75, 1.5, wallDepth, wallDepth + 0.55, terracotta);
    }
  };
  const addNarrowBay = (x: number) => {
    addWindow(mesh, x, 0.7, 2.1, 4.1, wallDepth, {
      frameColor: bronzeDark,
      frameWidth: 0.2,
      uv: [2, 2],
    });
    for (const [y, windowHeight] of [
      [6, 9.8],
      [17.1, 6],
    ]) {
      addWindow(mesh, x, y, 1.9, windowHeight, wallDepth, {
        frameColor: copperGreen,
        frameWidth: 0.25,
        uv: [2, windowHeight > 8 ? 6 : 4],
      });
      addWallSlab(mesh, x, y + windowHeight * 0.46, 1.9, 0.8, wallDepth, wallDepth + 0.25, copperGreen);
    }
  };
  let facade = buildFacade(
    mesh,
    [
      [384.2, -159.4],
      [402.8, -80.6],
    ],
    facadeStyle,
  );
  for (let i = 0; i < 6; i++) {
    facade.go(3.4 + i * 12.4);
    addWideBay(1.7);
    addNarrowBay(8);
    if (i == 3) {
      addPediment(mesh, 1.7, 26, 9.4, 2.6, 0, 1.1, stoneGrey);
      addMedallion(mesh, 1.7, 27.1, 1.6, 0.7, 1.2, terracotta, 0.2, 8);
    }
  }
  facade = buildFacade(
    mesh,
    [
      [397, -74.6],
      [371.5, -79.6],
    ],
    facadeStyle,
  );
  facade.go(7);
  addNarrowBay(0);
  facade.go(13.4);
  addWideBay(0);
  facade.go(20.4);
  addNarrowBay(0);
  const towerX = 396.4;
  const towerZ = -81.2;
  mesh
    .at(towerX, towerZ, 0)
    .lathe(
      0,
      0,
      0,
      [
        [7.2, 0],
        [7.2, 26],
        [7.8, 26.1],
        [7.8, 26.6],
        [7.1, 26.7],
        [7.1, 28.9],
        [7.4, 29],
        [7.4, 29.4],
        [3.4, 29.6],
      ],
      15,
      stoneGrey,
      {
        segments: 32,
      },
    )
    .lathe(
      0,
      16.3,
      0,
      [
        [7.2, 0],
        [7.6, 0.1],
        [7.6, 0.4],
        [7.2, 0.5],
      ],
      15,
      stoneGrey,
      {
        segments: 32,
      },
    );
  for (const [turn, windowWidth] of [
    [135, 4.6],
    [82, 2],
    [188, 2],
  ]) {
    mesh.at(towerX, towerZ, turn);
    for (const [y, windowHeight, archRadius, uvRows] of [
      [0.7, 4.2, 0, 2],
      [6, 4.4, 0, 3],
      [11, 4.8, 0.9, 3],
      [17.4, 2.4, 0, 2],
      [20.8, 2.4, 0, 2],
    ]) {
      addWallSlab(mesh, 0, y - 0.2, windowWidth + 0.7, windowHeight + 0.4, 6.4, 7.25, stoneGrey);
      addWindow(mesh, 0, y, windowWidth, windowHeight, 7.25, {
        r: archRadius,
        frameColor: y < 1 ? bronzeDark : copperGreen,
        frameWidth: 0.2,
        uv: [windowWidth > 3 ? 4 : 2, uvRows],
      });
    }
  }
  for (const [letter, turn] of [
    ['Д', 113],
    ['Л', 135],
    ['Т', 157],
  ] satisfies [letter: string, turn: number][]) {
    mesh.at(towerX, towerZ, turn);
    addInscription(mesh, letter, [0, 27, 7.2], [1, 0, 0], [0, 0, 1], 1.5, 11, [210, 160, 70]);
  }
  mesh
    .at(towerX, towerZ, 0)
    .lathe(
      0,
      29.4,
      0,
      [
        [3.5, 0],
        [3.5, 1.6],
        [2, 1.7],
        [2, 6],
      ],
      15,
      stoneGrey,
      {
        segments: 20,
      },
    )
    .lathe(
      0,
      34.8,
      0,
      [
        [2, 0],
        [3.3, 0],
        [3.3, 0.6],
        [3.6, 0.8],
        [3.6, 1.1],
        [2.6, 1.5],
        [2.6, 2.1],
        [2.2, 2.3],
        [1, 3.6],
        [0.55, 4.6],
        [0.1, 14.5],
      ],
      15,
      [190, 188, 182],
      {
        segments: 20,
      },
    );
  for (let i = 0; i < 10; i++) {
    const angle = (i * Math.PI) / 5;
    mesh
      .lathe(
        Math.cos(angle) * 2.9,
        31,
        Math.sin(angle) * 2.9,
        [
          [0.3, 0],
          [0.3, 2.7],
        ],
        15,
        stoneGrey,
        {
          segments: 7,
        },
      )
      .box(Math.cos(angle) * 2.9, 33.6, Math.sin(angle) * 2.9, 0.7, 1.2, 0.7, 15, terracotta);
  }
  return mesh;
}
