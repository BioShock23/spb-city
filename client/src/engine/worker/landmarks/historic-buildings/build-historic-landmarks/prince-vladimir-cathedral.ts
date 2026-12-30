import { addChurchWindow, churchGold, plinthGranite, whiteStone, windowGlass } from '../kit.ts';
import type { MeshBuilder } from '../../../../shared/geometry/mesh-builder.ts';

const cathedralWhite = [236, 232, 220];
const roofGreen = [74, 92, 84];

/** стены, крыши и апсида */
const addWalls = (mesh: MeshBuilder) => {
  mesh
    .box(9, 0, 0, 33, 1, 30, 2, plinthGranite)
    .box(-15, 0, 0, 17, 1, 13, 2, plinthGranite)
    .box(9, 1, 0, 31, 15, 20, 15, cathedralWhite)
    .box(9, 1, 0, 20, 15, 28, 15, cathedralWhite)
    .box(-13, 1, 0, 14, 11, 11, 15, cathedralWhite)
    .box(9, 16, 0, 32, 1, 21, 15, whiteStone)
    .box(9, 16, 0, 21, 1, 29.2, 15, whiteStone)
    .box(-13, 12, 0, 14.6, 0.7, 12, 15, whiteStone)
    .box(9, 17, 0, 29, 0.9, 18, 3, roofGreen)
    .box(-13, 12.7, 0, 13.4, 0.8, 10.6, 3, roofGreen)
    .lathe(
      24,
      1,
      0,
      [
        [6.4, 0],
        [6.4, 12],
        [6.9, 12.2],
        [6.9, 12.8],
        [0.1, 16],
      ],
      15,
      cathedralWhite,
      {
        segments: 28,
      },
    );
};

/** окна, пилястры и боковые фронтоны */
const addSides = (mesh: MeshBuilder) => {
  for (const side of [1, -1]) {
    for (const x of [3, 9, 15]) {
      addChurchWindow(mesh, x, 3, side * 14.05, 2, 4.6, 0);
      addChurchWindow(mesh, x, 10.4, side * 14.05, 1.7, 2.6, 0, whiteStone, 0);
    }
    for (const x of [-3.5, 21.5]) {
      addChurchWindow(mesh, x, 3, side * 10.05, 1.8, 4.6, 0);
      addChurchWindow(mesh, x, 10.4, side * 10.05, 1.5, 2.6, 0, whiteStone, 0);
    }
    for (const x of [-0.6, 6, 12, 18.6]) {
      mesh.box(x, 1, side * 14.1, 1, 15, 0.5, 15, whiteStone);
    }
    for (const x of [-6, 24]) {
      mesh.box(x, 1, side * 10.1, 1, 15, 0.5, 15, whiteStone);
    }
    mesh.addPediment(9, 17, side * 13.7, 14, 3.4, 1.2, 15, cathedralWhite);
    for (const x of [-17, -11]) {
      addChurchWindow(mesh, x, 3, side * 5.55, 1.5, 4.4, 0);
    }
  }
};

/** барабан с окнами, купол и золотая главка */
const addCathedralDome = (mesh: MeshBuilder, x: number, z: number, y: number, radius: number, drumHeight: number, crossSize: number) => {
  mesh
    .lathe(
      x,
      y,
      z,
      [
        [radius, 0],
        [radius, drumHeight],
        [radius * 1.12, drumHeight + 0.3],
        [radius * 1.12, drumHeight + 0.8],
        [radius, drumHeight + 0.9],
      ],
      15,
      cathedralWhite,
      {
        segments: 24,
      },
    )
    .dome(x, y + drumHeight + 0.9, z, radius * 1.02, radius * 0.92, 3, roofGreen, {
      segments: 24,
    })
    .lathe(
      x,
      y + drumHeight + 0.9 + radius * 0.88,
      z,
      [
        [radius * 0.26, 0],
        [radius * 0.26, radius * 0.36],
        [radius * 0.34, radius * 0.5],
        [radius * 0.12, radius * 0.85],
        [0.03, radius * 1.05],
      ],
      11,
      churchGold,
      {
        segments: 12,
      },
    )
    .cross(x, y + drumHeight + 0.9 + radius * 1.9, z, crossSize);
  for (let i = 0; i < 8; i++) {
    const angle = (i * Math.PI) / 4;
    mesh
      .lathe(
        x,
        y + drumHeight * 0.18,
        z,
        [
          [radius + 0.05, 0],
          [radius + 0.05, drumHeight * 0.64],
        ],
        18,
        windowGlass,
        {
          segments: 2,
          startAngle: angle - 0.17,
          arc: 0.34,
        },
      )
      .bar(
        x + Math.cos(angle + 0.39) * (radius + 0.05),
        y,
        z + Math.sin(angle + 0.39) * (radius + 0.05),
        x + Math.cos(angle + 0.39) * (radius + 0.05),
        y + drumHeight,
        z + Math.sin(angle + 0.39) * (radius + 0.05),
        radius * 0.07,
        15,
        whiteStone,
      );
  }
};

/** колокольня в два яруса */
const addBellTower = (mesh: MeshBuilder) => {
  mesh
    .box(-19, 1, 0, 9.4, 20, 9.4, 15, cathedralWhite)
    .box(-19, 12, 0, 10.4, 0.7, 10.4, 15, whiteStone)
    .box(-19, 21, 0, 10.6, 0.9, 10.6, 15, whiteStone)
    .box(-19, 21.9, 0, 7.6, 11.6, 7.6, 15, cathedralWhite)
    .box(-19, 33.5, 0, 8.8, 0.9, 8.8, 15, whiteStone);
  for (const side of [1, -1]) {
    addChurchWindow(mesh, -19, 14, side * 4.75, 1.7, 4.8, 0);
    addChurchWindow(mesh, -19, 23.6, side * 3.85, 2.2, 7, 0);
    addChurchWindow(mesh, -19 + side * 3.85, 23.6, 0, 2.2, 7, 1);
    for (const side2 of [1, -1]) {
      mesh
        .box(-19 + side * 4.5, 1, side2 * 4.5, 1, 20, 1, 15, whiteStone)
        .box(-19 + side * 3.6, 21.9, side2 * 3.6, 0.9, 11.6, 0.9, 15, whiteStone);
    }
  }
  addChurchWindow(mesh, -23.75, 14, 0, 1.7, 4.8, 1);
  mesh.box(-23.8, 1, 0, 0.3, 6, 3.4, 15, whiteStone).box(-23.9, 1, 0, 0.25, 5, 2.3, 15, [92, 62, 42]);
  addCathedralDome(mesh, -19, 0, 34.4, 2.9, 4.6, 1.1);
};

/** Князь-Владимирский собор */
export const addPrinceVladimirCathedral = (mesh: MeshBuilder) => {
  mesh.at(-1137, 1409, -8.8);
  addWalls(mesh);
  addSides(mesh);
  addCathedralDome(mesh, 9.6, 0, 17.5, 5.8, 8, 1.3);
  for (const side of [1, -1]) {
    for (const side2 of [1, -1]) {
      addCathedralDome(mesh, 9.6 + side * 9.4, side2 * 7.6, 17.3, 3.1, 6, 0.9);
    }
  }
  addBellTower(mesh);
  mesh.round(9, 0, 15).round(-17, 0, 6);
};
