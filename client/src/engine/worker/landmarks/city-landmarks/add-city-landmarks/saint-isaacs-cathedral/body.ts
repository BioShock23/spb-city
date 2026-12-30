import { pedestalGranite } from '../../kit.ts';
import { addColumn, addPediment, addWindow } from '../../../facade-kit/kit.ts';
import { addWallSlab } from '../../../../../shared/geometry/relief-primitives.ts';
import { isaacBronze, isaacPlinth, isaacStone } from './colors.ts';
import type { MeshBuilder } from '../../../../../shared/geometry/mesh-builder.ts';

/** ступени, стены и аттик */
export const addBody = (mesh: MeshBuilder) => {
  const isaacBodyHeight = 30;
  mesh.box(0, 0, 0, 100, 1.6, 88, 2, pedestalGranite);
  for (let i = 0; i < 4; i++) {
    mesh.box(0, 0.1 + i * 0.4, 0, 104 - i * 1, 0.4, 92 - i * 1, 2, pedestalGranite);
  }
  mesh
    .box(0, 1.6, 0, 78, isaacBodyHeight, 50, 2, isaacStone)
    .box(0, 1.6, 0, 78.8, 2.6, 50.8, 2, isaacPlinth)
    .box(0, 24.4, 0, 79, 1, 51, 15, isaacPlinth)
    .box(0, 27.6, 0, 80.2, 0.7, 52.2, 15, isaacPlinth)
    .box(0, 28.3, 0, 81.4, 0.8, 53.4, 15, isaacPlinth)
    .box(0, 1.6 + isaacBodyHeight, 0, 70, 9.4, 42, 2, isaacStone)
    .box(0, 32, 0, 71, 1, 43, 15, isaacPlinth)
    .box(0, 39.9, 0, 71.4, 0.6, 43.4, 15, isaacPlinth)
    .box(0, 40.5, 0, 72.6, 0.8, 44.6, 15, isaacPlinth);
};

/** окна, пилястры и угловые ангелы по бокам от портика */
export const addFacadeSides = (mesh: MeshBuilder) => {
  for (const side of [1, -1]) {
    addWindow(mesh, side * 30.6, 6.2, 3.6, 9.4, 25, {
      r: 1.8,
      uv: [4, 8],
      frameColor: isaacPlinth,
      frameWidth: 0.5,
      depth: 0.3,
      segments: 6,
    });
    for (const columnSide of [1, -1]) {
      addColumn(mesh, side * 30.6 + columnSide * 2.9, 5.2, 25.5, 0.42, 10.8, isaacPlinth, isaacPlinth);
    }
    addWallSlab(mesh, side * 30.6, 16, 8, 0.9, 25, 26.4, isaacPlinth);
    addPediment(mesh, side * 30.6, 16.9, 8.6, 2, 25, 26.5, isaacPlinth);
    addWallSlab(mesh, side * 30.6, 4.2, 7.6, 1, 25, 26.2, isaacPlinth);
    addWallSlab(mesh, side * 30.6, 20.4, 6, 2.6, 25, 25.15, isaacPlinth);
    for (const pilasterX of [23.8, 26, 35.4, 37.8]) {
      addWallSlab(mesh, side * pilasterX, 4.2, 1.7, 17.6, 25, 25.4, isaacPlinth);
      addWallSlab(mesh, side * pilasterX, 21.8, 2, 2.4, 25, 25.65, isaacBronze);
    }
    for (const shaftX of [24.4, 31.4]) {
      addWallSlab(mesh, side * shaftX, 33, 1.7, 6.9, 21, 21.3, isaacPlinth);
    }
    mesh.box(side * 33.4, 41.3, 19.6, 3.4, 1.4, 3.4, 2, isaacStone);
    mesh
      .hero(side * 33.4 - 1, 42.7, 19.6, 1.9, side > 0 ? 0.6 : 2.5, 23, isaacBronze, {
        wing: 1,
        robe: 1,
        arm: 1,
      })
      .hero(side * 33.4 + 1.2, 42.7, 19.6, 1.9, side > 0 ? 0.6 : 2.5, 23, isaacBronze, {
        wing: 1,
        robe: 1,
      })
      .lathe(
        side * 33.4,
        42.7,
        21,
        [
          [0.5, 0],
          [0.2, 0.5],
          [0.2, 2.6],
          [0.7, 3.2],
          [0.1, 4],
        ],
        23,
        isaacBronze,
        {
          segments: 7,
        },
      );
    for (const statueX of [21.6, 38.6]) {
      mesh.box(side * statueX, 29.1, 25.6, 1.8, 1.2, 1.8, 2, isaacStone).man(side * statueX, 30.3, 25.6, 2.3, 23, isaacBronze);
    }
  }
};
