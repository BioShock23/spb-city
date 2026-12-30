import { addTrophyStatue } from '../../../facade-kit.ts';
import { paleStone, plasterWhite } from '../colors.ts';
import { addMedallion, addWallSlab } from '../../../../../shared/geometry/relief-primitives.ts';
import { addRoofStatue } from '../../../facade-kit/build-winter-palace-facades.ts';
import { addWindow } from '../../../facade-kit/kit.ts';
import { pedestalGranite } from '../../kit.ts';
import { admiraltyYellow } from './wings.ts';
import type { MeshBuilder } from '../../../../../shared/geometry/mesh-builder.ts';

/** фриз с медальонами и рельеф с фигурами над аркой */
const addFrieze = (mesh: MeshBuilder) => {
  for (let i = 0; i < 17; i++) {
    const x = (i - 8) * 1.56;
    addWallSlab(mesh, x, 17.7, 0.62, 1.5, 13.25, 13.4, admiraltyYellow, 15, 0);
    addMedallion(mesh, x + 0.78, 18.45, 13.25, 0.42, 0.5, paleStone, 0.18, 14);
  }
  addWallSlab(mesh, 0, 19.7, 28, 0.5, 13.2, 14.1, plasterWhite);
  addWallSlab(mesh, 0, 21.2, 23.4, 3, 12.6, 12.75, plasterWhite, 15, 0);
  for (let i = 0; i < 21; i++) {
    const x = (i - 10) * 1.06 + Math.sin(i * 2.7) * 0.2;
    const isCenter = i == 10;
    addRoofStatue(
      mesh,
      x,
      21.3 + (isCenter ? 0.35 : 0),
      12.82,
      (isCenter ? 1.22 : 1.1) + Math.sin(i * 2.4) * 0.07,
      paleStone,
      i == 6 || i == 14 ? 2 : i & 1 ? 1 : 3,
    );
    if (i % 4 == 2) {
      addMedallion(mesh, x + 0.5, 21.95, 12.9, 0.3, 0.5, paleStone, 0.16, 9);
    }
  }
  addWallSlab(mesh, 0, 21.2, 23.4, 0.22, 12.6, 13, plasterWhite);
  addWallSlab(mesh, 0, 24, 23.4, 0.2, 12.6, 13, plasterWhite);
};

/** окна и трофеи сбоку от арки */
const addSideReliefs = (mesh: MeshBuilder, side: number) => {
  addTrophyStatue(mesh, side * 5.7, 12.7, 13.72, 1.9, side, 15, paleStone);
  for (const y of [4.4, 9]) {
    addWindow(mesh, side * 10, y + 0.4, 1.7, y > 5 ? 2.6 : 2.8, 13, {
      uv: [2, 4],
      sill: 1,
    });
  }
  addWallSlab(mesh, side * 10, 13.6, 3.2, 2.2, 13, 13.12, plasterWhite, 15, 0);
  for (const flank of [-1, 1]) {
    mesh
      .bar(side * 10 - flank * 1.25, 13.85, 13.2, side * 10 + flank * 1.15, 15.5, 13.2, 0.055, 15, paleStone)
      .bar(side * 10 - flank * 1.35, 14.5, 13.2, side * 10 + flank * 1.3, 15, 13.2, 0.045, 15, paleStone)
      .tube(
        [
          [side * 10 + flank * 0.5, 15.2, 13.16, 0.3, 0.1],
          [side * 10 + flank * 0.95, 15.1, 13.16, 0.34, 0.1],
          [side * 10 + flank * 1.4, 14.75, 13.16, 0.2, 0.07],
        ],
        15,
        paleStone,
        {
          segments: 6,
          sub: 1,
        },
      );
  }
  addMedallion(mesh, side * 10, 14.55, 13.12, 0.55, 0.72, paleStone, 0.28, 14);
  addMedallion(mesh, side * 10, 14.6, 13.36, 0.2, 0.26, paleStone, 0.12, 10);
  mesh.ball(side * 10, 15.42, 13.24, 0.24, 0.26, 0.2, 15, paleStone, 9);
  addWallSlab(mesh, side * 8.8, 8.1, 8.2, 0.45, 13, 13.2, plasterWhite);
};

/** нимфы, которые держат небесную сферу */
const addGlobeBearers = (mesh: MeshBuilder, side: number) => {
  mesh.box(side * 7.6, 0, 14.9, 4, 2.9, 3, 2, pedestalGranite);
  for (let i = 0; i < 3; i++) {
    const angle = i * 2.1 + 0.5;
    addRoofStatue(mesh, side * 7.6 + Math.cos(angle) * 0.75, 2.9, 14.9 + Math.sin(angle) * 0.6, 2.1, paleStone, 3);
  }
  mesh
    .ball(side * 7.6, 8, 14.9, 1.35, 1.35, 1.35, 15, paleStone, 26)
    .lathe(
      side * 7.6,
      7.86,
      14.9,
      [
        [1.34, 0],
        [1.45, 0.02],
        [1.45, 0.26],
        [1.34, 0.28],
      ],
      15,
      paleStone,
      {
        segments: 30,
      },
    )
    .ball(side * 7.6, 9.42, 14.9, 0.14, 0.18, 0.14, 15, paleStone, 8);
  for (const [ringTilt, ringWidth] of [
    [0.42, 0.085],
    [-0.42, 0.06],
    [1.57, 0.05],
  ]) {
    const ringPoints = [];
    for (let i = 0; i <= 24; i++) {
      const angle = (i / 24) * 6.2832;
      const cosA = Math.cos(angle) * 1.38;
      const sinA = Math.sin(angle) * 1.38;
      ringPoints.push([side * 7.6 + cosA * Math.cos(ringTilt), 8 + cosA * Math.sin(ringTilt), 14.9 + sinA, ringWidth, ringWidth]);
    }
    mesh.tube(ringPoints, 15, paleStone, {
      segments: 5,
      sub: 1,
      open: 1,
    });
  }
  mesh.lathe(
    side * 7.6,
    6.35,
    14.9,
    [
      [0.95, 0],
      [0.6, 0.15],
      [0.5, 0.45],
    ],
    15,
    paleStone,
    {
      segments: 14,
    },
  );
};

/** сидящие воины на углах аттика */
const addCornerWarriors = (mesh: MeshBuilder) => {
  for (const side of [-1, 1]) {
    mesh.box(side * 11.6, 25.9, 11.6, 2.4, 1.3, 2.4, 15, plasterWhite);
    mesh.hero(side * 11.6, 28, 11.6, 1.9, Math.PI / 2, 15, paleStone, {
      seat: 1,
      cloak: 1,
    });
  }
};

/** куб башни с проездной аркой */
export const addGateArch = (mesh: MeshBuilder) => {
  mesh.at(-399, -176, 37.4);
  mesh
    .arch(0, 0, 0, 26, 20, 26, 8.6, 13.2, 15, admiraltyYellow, {
      in: [214, 178, 112],
    })
    .box(0, 20, 0, 27.4, 0.5, 27.4, 15, plasterWhite)
    .box(0, 20.5, 0, 25.2, 4.6, 25.2, 15, admiraltyYellow)
    .box(0, 25.1, 0, 27, 0.8, 27, 15, plasterWhite)
    .box(0, 17.4, 0, 26.5, 2.6, 26.5, 15, plasterWhite);
  for (const turn of [0, 180]) {
    mesh.at(-399, -176, 37.4 + turn);
    addFrieze(mesh);
    for (const side of [-1, 1]) {
      addSideReliefs(mesh, side);
      addGlobeBearers(mesh, side);
    }
    addCornerWarriors(mesh);
  }
  mesh.at(-399, -176, 37.4);
  mesh.solid(0, 14.9, 19, 3);
  mesh.solid(0, -14.9, 19, 3);
};
