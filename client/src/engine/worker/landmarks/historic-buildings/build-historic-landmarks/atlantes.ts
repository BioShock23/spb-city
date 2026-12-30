import { addChurchWindow, plinthGranite, whiteStone, windowGlass } from '../kit.ts';
import type { MeshBuilder } from '../../../../shared/geometry/mesh-builder.ts';

/** портик Нового Эрмитажа с десятью атлантами */
export const addHermitageAtlantes = (mesh: MeshBuilder) => {
  mesh.at(66.4, 212, 37.2);
  const atlasGranite = [112, 116, 120];
  const porticoStone = [204, 196, 172];
  mesh.box(0, 0, 2.4, 19, 0.45, 5.6, 2, plinthGranite).box(0, 0.45, 2.2, 18, 0.4, 4.8, 2, plinthGranite);
  const atlasSpots = [
    [-7.4, 3.9],
    [-5.6, 3.9],
    [-2, 3.9],
    [2, 3.9],
    [5.6, 3.9],
    [7.4, 3.9],
    [-7.4, 1.6],
    [-5.6, 1.6],
    [5.6, 1.6],
    [7.4, 1.6],
  ];
  for (const [x, z] of atlasSpots) {
    mesh.box(x, 0.85, z, 1.25, 1.5, 1.25, 2, [120, 112, 108]);
    mesh.hero(x, 2.35, z, 2.78, Math.PI / 2, 16, atlasGranite, {
      isAtlant: 1,
      cloth: 1,
    });
    mesh.box(x, 7.3, z, 1.2, 0.45, 1.2, 15, porticoStone);
  }
  mesh
    .box(0, 7.75, 2.3, 17.6, 1.1, 5, 15, porticoStone)
    .box(0, 8.85, 2.3, 18.4, 0.35, 5.6, 15, whiteStone)
    .box(0, 9.2, 4.7, 17.4, 0.9, 0.25, 15, porticoStone);
  for (const side of [1, -1]) {
    mesh.box(side * 8.6, 9.2, 2.4, 0.25, 0.9, 4.8, 15, porticoStone);
  }
  for (const x of [-3.8, 0, 3.8]) {
    mesh.box(x, 0.85, 0.1, 2, 4.6, 0.2, 18, [70, 52, 38]);
  }
  mesh.solid(-6.5, 2.8, 3.2, 3.6).solid(6.5, 2.8, 3.2, 3.6).solid(-2, 3.9, 1.3, 1.3).solid(2, 3.9, 1.3, 1.3);
};

/** два фасада дворца Белосельских-Белозерских с атлантами */
export const addBeloselskyPalace = (mesh: MeshBuilder) => {
  for (const [x, y, heading, width] of [
    [1614.9, -684.3, 75.2, 17],
    [1563, -698.1, 158.8, 17],
  ]) {
    mesh.at(x, y, heading + 90);
    const creamTrim = [232, 212, 184];
    const palacePink = [206, 128, 112];
    mesh
      .box(0, 0, 0.6, width, 15.2, 1.2, 15, palacePink)
      .box(0, 15.2, 0.8, width + 1, 0.9, 2.2, 15, creamTrim)
      .box(0, 5.9, 1.2, width + 0.4, 0.6, 2.6, 15, creamTrim);
    for (const side of [-1, 1]) {
      for (const share of [0.5, 0.2]) {
        const x = side * width * (share == 0.5 ? 0.44 : 0.17);
        mesh
          .box(x, 0, 1.7, 1.1, 1.9, 1.1, 2, plinthGranite)
          .hero(x, 1.9, 1.75, 2.6, Math.PI / 2, 15, creamTrim, {
            isAtlant: 1,
            cloth: 1,
            nude: 1,
          })
          .col(x, 6.5, 1.75, 0.5, 8.7, 15, creamTrim);
      }
    }
    for (const x of [-width * 0.305, 0, width * 0.305]) {
      addChurchWindow(mesh, x, 8, 1.25, 1.9, 4.6, 0, creamTrim);
      mesh.box(x, 0.4, 1.25, x ? 1.8 : 2.6, 4.4, 0.2, 18, x ? windowGlass : [70, 48, 36]);
    }
    mesh.addPediment(0, 16.1, 0.8, width * 0.55, 3, 2, 15, creamTrim);
    for (const side of [-1, 1]) {
      mesh.lathe(
        side * width * 0.42,
        16.1,
        1,
        [
          [0.6, 0],
          [0.75, 0.9],
          [0.4, 1.5],
          [0.1, 2.2],
        ],
        15,
        creamTrim,
        {
          segments: 10,
        },
      );
    }
  }
};
