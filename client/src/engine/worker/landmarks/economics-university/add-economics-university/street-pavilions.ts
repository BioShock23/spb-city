import { addDentils, bankOchre, bankPlinth, bankRoof, bankWhite, bankYellow, oakBrown } from '../../arches-and-bank.ts';
import { addBalustrade, addPediment, addWindow } from '../../facade-kit/kit.ts';
import { addFlatPolygon, addMedallion, addWallSlab } from '../../../../shared/geometry/relief-primitives.ts';
import { placeCampus } from './campus.ts';
import type { MeshBuilder } from '../../../../shared/geometry/mesh-builder.ts';

const halfWidth = 15.85;

/** половина павильона: стена с пилястрами и окнами, колонна, гирлянды */
const addPavilionSide = (mesh: MeshBuilder, side: number) => {
  addWallSlab(mesh, side * 10.8, 0, 10.1, 9.5, -2.6, 0.35, bankYellow);
  addWallSlab(mesh, side * 10.8, 0, 10.1, 1, -2.6, 0.55, bankPlinth, 2);
  for (let y = 1.6; y < 6; y += 0.62) {
    addWallSlab(mesh, side * 10.8, y, 10, 0.05, 0.3, 0.38, bankOchre, 15, 0);
  }
  addWallSlab(mesh, side * 10.8, 6, 10.1, 0.2, 0.35, 0.5, bankWhite);
  for (const pilasterX of [6.7, 10.45, 14.9]) {
    addWallSlab(mesh, side * pilasterX, 1, 1.75, 7.9, 0.35, 0.72, bankWhite);
    addWallSlab(mesh, side * pilasterX, 8.9, 2.05, 0.6, 0.35, 0.9, bankWhite);
  }
  for (const windowX of [8.55, 12.65]) {
    addWindow(mesh, side * windowX, 1.6, 1.5, 3.6, 0.35, {
      uv: [2, 6],
      sill: 1,
    });
    addWallSlab(mesh, side * windowX, 5.35, 0.5, 0.6, 0.35, 0.6, bankWhite);
    addWallSlab(mesh, side * windowX, 6.6, 1.6, 1.8, 0.35, 0.42, bankWhite);
    addWallSlab(mesh, side * windowX, 6.75, 1.3, 1.5, 0.35, 0.46, bankYellow);
  }
  mesh.col(side * 2.1, 0.6, -0.4, 0.62, 8.9, 15, bankWhite);
  addBalustrade(mesh, Math.min(side * 2.8, side * 5.7), Math.max(side * 2.8, side * 5.7), 0.6, -0.4, bankWhite, 1.1, 0.4);
  for (let i = 0; i < 4; i++) {
    const swagX = side * (6.6 + i * 2.55);
    addMedallion(mesh, swagX, 10.25, 0.62, 0.28, 0.36, bankWhite, 0.2, 8);
    mesh.tube(
      [
        [swagX + 0.3, 10.45, 0.66, 0.07],
        [swagX + 0.8, 10.05, 0.72, 0.13],
        [swagX + 1.28, 9.92, 0.74, 0.17],
        [swagX + 1.76, 10.05, 0.72, 0.13],
        [swagX + 2.26, 10.45, 0.66, 0.07],
      ],
      15,
      bankWhite,
      {
        segments: 5,
        sub: 1,
      },
    );
  }
};

/** ниша входа между колоннами */
const addEntranceNiche = (mesh: MeshBuilder) => {
  addWallSlab(mesh, 0, 0, 11.5, 9.5, -2.7, -2.6, bankYellow, 15, 0);
  addWallSlab(mesh, 0, 0, 11.6, 0.6, -2.6, 0.6, bankPlinth, 2, 2);
  addWindow(mesh, 0, 0.6, 2, 3.4, -2.6, {});
  addWallSlab(mesh, 0, 0.6, 1.8, 2.6, -2.6, -2.38, oakBrown);
  for (const side of [-1, 1]) {
    addWindow(mesh, side * 3.9, 1.8, 1.4, 2.8, -2.6, {
      sill: 1,
    });
  }
  for (const windowX of [-3.9, 0, 3.9]) {
    addWindow(mesh, windowX, 6.4, 1.3, 1.7, -2.6, {});
  }
};

/** карниз, фронтон и двускатная крыша */
const addPavilionTop = (mesh: MeshBuilder) => {
  addWallSlab(mesh, 0, 9.5, 2 * halfWidth, 1.5, -2.6, 0.62, bankWhite, 15, 5);
  addDentils(mesh, -halfWidth, halfWidth, 10.86, 0.62);
  addWallSlab(mesh, 0, 11.08, 2 * halfWidth + 1.4, 0.52, -2, 1.35, bankWhite);
  addPediment(mesh, 0, 11.6, 2 * halfWidth + 1.8, 5.1, -3, 1.35, bankWhite);
  addFlatPolygon(
    mesh,
    [
      [-halfWidth + 1.2, 11.98],
      [halfWidth - 1.2, 11.98],
      [0, 16.15],
    ],
    1.39,
    bankYellow,
  );
  for (const side of [1, -1]) {
    mesh.face(
      [
        [side * (halfWidth + 0.95), 11.65, 1.25],
        [side * (halfWidth + 0.95), 11.65, -3],
        [0, 16.76, -3],
        [0, 16.76, 1.25],
      ],
      [0, 1, 0],
      3,
      bankRoof,
    );
  }
  for (let i = -15; i < 16; i++) {
    if (i) {
      addWallSlab(mesh, i * 1.02, 16.05 - Math.abs(i) * 0.304, 0.45, 0.22, 1.36, 1.62, bankWhite, 15, 5);
    }
  }
};

/** два павильона на Садовой по краям ограды */
export const addStreetPavilions = (mesh: MeshBuilder) => {
  for (const pavilionX of [76.9, -75.7]) {
    placeCampus(mesh, pavilionX, 0.9);
    for (const side of [-1, 1]) {
      addPavilionSide(mesh, side);
    }
    addEntranceNiche(mesh);
    addPavilionTop(mesh);
  }
};
