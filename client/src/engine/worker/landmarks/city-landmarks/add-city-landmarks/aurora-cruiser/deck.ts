import { fittingsDark, portholeColor, shipGrey } from './kit.ts';
import type { MeshBuilder } from '../../../../../shared/geometry/mesh-builder.ts';

/** шлюпки на шлюпбалках */
export const addBoats = (mesh: MeshBuilder, side: number) => {
  for (const boatX of [-14, -3, 7.5, 17]) {
    mesh.tube(
      [
        [boatX - 3.6, 10.6, side * 5.2, 0.12, 0.12],
        [boatX - 2.4, 10.45, side * 5.2, 0.6, 0.7],
        [boatX, 10.4, side * 5.2, 0.72, 0.9],
        [boatX + 2.4, 10.45, side * 5.2, 0.6, 0.7],
        [boatX + 3.6, 10.7, side * 5.2, 0.12, 0.12],
      ],
      40,
      [226, 226, 218],
      {
        segments: 8,
      },
    );
    for (const davitX of [-2.2, 2.2]) {
      mesh
        .bar(boatX + davitX, 7, side * 4.6, boatX + davitX, 11.8, side * 4.9, 0.09, 23, shipGrey)
        .bar(boatX + davitX, 11.8, side * 4.9, boatX + davitX, 12, side * 5.6, 0.07, 23, shipGrey);
    }
  }
};

/** раструбы вентиляции */
export const addVents = (mesh: MeshBuilder, side: number) => {
  for (const ventX of [25, -23.5, -18, 1.2]) {
    mesh
      .lathe(
        ventX,
        7,
        side * 3.6,
        [
          [0.45, 0],
          [0.45, 2.6],
        ],
        40,
        shipGrey,
        {
          segments: 10,
        },
      )
      .ball(ventX + 0.25, 9.8, side * 3.6, 0.6, 0.62, 0.6, 40, shipGrey, 10)
      .bar(ventX + 0.55, 9.85, side * 3.6, ventX + 0.95, 9.95, side * 3.6, 0.5, 18, [120, 40, 34], 0.56);
  }
};

/** шпиль и якорь на носу */
export const addAnchor = (mesh: MeshBuilder, side: number) => {
  mesh
    .lathe(
      54,
      9.4,
      side * 1.2,
      [
        [0.4, 0],
        [0.3, 0.4],
        [0.4, 0.8],
      ],
      23,
      fittingsDark,
      {
        segments: 8,
      },
    )
    .bar(57, 7.4, side * 2.55, 56.8, 4.9, side * 2.75, 0.15, 23, fittingsDark)
    .tube(
      [
        [55.8, 5.7, side * 3.1, 0.05],
        [56, 5, side * 3.1, 0.17],
        [56.8, 4.6, side * 2.85, 0.2],
        [57.6, 5, side * 2.6, 0.17],
        [57.8, 5.7, side * 2.55, 0.05],
      ],
      23,
      fittingsDark,
      {
        segments: 7,
        sub: 2,
      },
    )
    .bar(56.3, 7, side * 2.95, 57.7, 7, side * 2.5, 0.1, 23, fittingsDark);
};

/** ходовая рубка с мостиками */
export const addBridge = (mesh: MeshBuilder) => {
  mesh
    .box(31.2, 7, 0, 7.6, 5, 8, 40, shipGrey)
    .box(31.2, 12, 0, 5.6, 2.6, 6.4, 40, shipGrey)
    .box(31.6, 14.6, 0, 7, 0.25, 12.4, 40, shipGrey)
    .box(31.2, 12, 0, 7.6, 0.2, 13, 40, shipGrey);
  for (const side of [1, -1]) {
    for (let i = 0; i < 5; i++) {
      mesh.box(34.02, 12.9, -2.4 + i * 1.2, 0.06, 1, 0.9, 18, portholeColor);
    }
    for (let i = 0; i < 4; i++) {
      mesh.box(29.1 + i * 1.3, 12.9, side * 3.22, 0.95, 1, 0.06, 18, portholeColor);
    }
    mesh
      .rail(
        [
          [27.8, side * 6.3],
          [34.8, side * 6.1],
        ],
        12.2,
      )
      .rail(
        [
          [28.2, side * 6],
          [35, side * 6],
        ],
        14.85,
      );
  }
  mesh
    .rail(
      [
        [35, 6],
        [35, -6],
      ],
      14.85,
    )
    .rail(
      [
        [34.8, 6.1],
        [34.8, -6.1],
      ],
      12.2,
    );
};

/** надстройки посередине и на корме */
export const addCabins = (mesh: MeshBuilder) => {
  mesh
    .box(2, 7, 0, 44, 2.2, 7.6, 40, shipGrey)
    .box(-27.5, 5.5, 0, 9, 3.6, 7, 40, shipGrey)
    .box(-28, 9.1, 0, 6, 0.2, 10, 40, shipGrey)
    .rail(
      [
        [-25, 5],
        [-31, 5],
        [-31, -5],
        [-25, -5],
      ],
      9.3,
    );
  for (const side of [1, -1]) {
    for (let i = 0; i < 12; i++) {
      mesh.bar(-17 + i * 3.4, 8.3, side * 3.8, -17 + i * 3.4, 8.3, side * 3.86, 0.22, 18, portholeColor, 0.02);
    }
  }
};
