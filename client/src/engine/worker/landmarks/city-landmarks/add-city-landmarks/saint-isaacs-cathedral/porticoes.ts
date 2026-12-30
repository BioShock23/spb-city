import { addPediment } from '../../../facade-kit/kit.ts';
import { addFlatPolygon, addWallSlab } from '../../../../../shared/geometry/relief-primitives.ts';
import { addRoofStatue } from '../../../facade-kit/build-winter-palace-facades.ts';
import { addCarvedDoor } from '../../../central-sights.ts';
import { isaacBronze, isaacPlinth, isaacRedGranite, isaacStone } from './colors.ts';
import type { MeshBuilder } from '../../../../../shared/geometry/mesh-builder.ts';

/** колонна из красного гранита с бронзовой капителью */
const addGraniteColumn = (mesh: MeshBuilder, x: number, z: number) => {
  mesh.shaft(x, 1.6, z, 1, 17.4, 16, isaacRedGranite, {
    baseMaterial: 23,
    baseColor: isaacBronze,
    capitalMaterial: 23,
    capitalColor: isaacBronze,
    cap: 2.5,
  });
};

/** большой портик: шестнадцать колонн, фронтон с фигурами и двери */
export const addMainPortico = (mesh: MeshBuilder) => {
  for (let i = 0; i < 8; i++) {
    addGraniteColumn(mesh, -20 + (i * 40) / 7, 38.5);
  }
  for (const x of [20, -20]) {
    for (const z of [33, 28]) {
      addGraniteColumn(mesh, x, z);
    }
  }
  for (const x of [8.6, 2.9, -2.9, -8.6]) {
    addGraniteColumn(mesh, x, 33);
  }
  mesh
    .box(0, 19, 32.8, 43.2, 1.6, 13.4, 15, isaacStone)
    .box(0, 20.6, 32.8, 43, 1.7, 13.2, 15, isaacStone)
    .box(0, 22.3, 32.8, 45.4, 0.9, 15.6, 15, isaacPlinth);
  addWallSlab(mesh, 0, 20.95, 26, 0.95, 39.4, 39.5, [206, 168, 82], 11, 0);
  addPediment(mesh, 0, 23.2, 45.8, 8.2, 21, 40.8, isaacPlinth);
  addFlatPolygon(
    mesh,
    [
      [-20.6, 23.9],
      [20.6, 23.9],
      [0, 30.5],
    ],
    40.84,
    [74, 80, 68],
    23,
  );
  for (let i = -8; i <= 8; i++) {
    const figureHeight = (1 - Math.abs(i) / 9.6) * 2.9;
    addRoofStatue(mesh, i * 1.9, 23.9, 41, figureHeight * (i ? 1 : 1.12), isaacBronze, (i + 8) % 3);
  }
  for (const x of [-21.6, 0, 21.6]) {
    mesh.box(x, x ? 24 : 31.2, 39.6, 2, 1.2, 2, 2, isaacStone).man(x, x ? 25.2 : 32.4, 39.6, 2.7, 23, isaacBronze);
  }
  addCarvedDoor(mesh, 0, 1.6, 5.4, 10.6, 25.05, 5, isaacPlinth);
  for (const side of [1, -1]) {
    addCarvedDoor(mesh, side * 13, 1.6, 3.4, 7.2, 25.05, 4, isaacPlinth);
  }
};

/** портик в один ряд колонн */
export const addSidePortico = (mesh: MeshBuilder) => {
  for (let i = 0; i < 8; i++) {
    addGraniteColumn(mesh, -17.5 + i * 5, 46);
  }
  addWallSlab(mesh, 0, 19, 38.4, 3.3, 37, 47.2, isaacStone);
  addWallSlab(mesh, 0, 22.3, 40.6, 0.9, 37, 48.4, isaacPlinth);
  addWallSlab(mesh, 0, 20.95, 24, 0.95, 47.2, 47.3, [206, 168, 82], 11, 0);
  addPediment(mesh, 0, 23.2, 41, 7.4, 33, 48.6, isaacPlinth);
  addFlatPolygon(
    mesh,
    [
      [-18.4, 23.9],
      [18.4, 23.9],
      [0, 29.7],
    ],
    48.64,
    [74, 80, 68],
    23,
  );
  for (let i = -7; i <= 7; i++) {
    const figureHeight = (1 - Math.abs(i) / 8.6) * 2.6;
    addRoofStatue(mesh, i * 1.9, 23.9, 48.8, figureHeight, isaacBronze, (i + 8) % 3);
  }
  for (const x of [-19.4, 0, 19.4]) {
    mesh.box(x, x ? 24 : 30.4, 47.4, 2, 1.2, 2, 2, isaacStone).man(x, x ? 25.2 : 31.6, 47.4, 2.7, 23, isaacBronze);
  }
  addCarvedDoor(mesh, 0, 1.6, 5, 10, 39.05, 5, isaacPlinth);
};
