import { placeBetween } from './place-between.ts';
import type { MeshBuilder } from '../../../shared/geometry/mesh-builder.ts';

/** портик Каменноостровского театра */
export const addKamennyIslandTheatre = (mesh: MeshBuilder) => {
  mesh.at(-2273.7, 4203.6, 247.3);
  const pinkColor = [190, 166, 156];
  const whiteColor = [232, 230, 226];
  mesh
    .box(0, 0, 2, 22, 0.9, 4.6, 2, [150, 146, 140])
    .box(0, 0, 4.6, 20, 0.45, 1.2, 2, [150, 146, 140])
    .cols(-9.4, 3.4, 9.4, 3.4, 8, 0.9, 0.52, 9, 15, whiteColor)
    .box(0, 9.9, 1.8, 21.4, 1.4, 4, 15, whiteColor)
    .box(0, 11.3, 1.8, 22.2, 0.35, 4.8, 15, whiteColor)
    .addPediment(0, 11.65, 1.6, 21.8, 4.7, 4.2, 15, pinkColor);
  for (const side of [1, -1]) {
    mesh
      .bar(side * 11.3, 11.7, 3.9, 0, 16.6, 3.9, 0.28, 15, whiteColor)
      .tube(
        [
          [side * 0.5, 12.6, 3.9, 0.16],
          [side * 1.1, 13.4, 3.95, 0.18],
          [side * 0.7, 14.3, 3.95, 0.14],
          [side * 1, 15, 3.9, 0.1],
        ],
        15,
        whiteColor,
        {
          segments: 6,
        },
      )
      .tube(
        [
          [side * 1.2, 12.5, 3.9, 0.2],
          [side * 3, 13, 3.95, 0.24],
          [side * 5, 12.4, 3.9, 0.1],
        ],
        15,
        whiteColor,
        {
          segments: 6,
        },
      );
  }
  for (let i = -1; i < 2; i++) {
    mesh.bar(i * 0.25, 12.7, 3.95, i * 0.25, 14.6, 3.95, 0.05, 15, whiteColor).box(i * 3.9, 0.9, 0.1, 1.7, 3.2, 0.2, 15, [96, 84, 78]);
  }
  mesh.solid(0, 2, 22, 4.6);
};

/** колоннада и портик Каменноостровского дворца */
export const addKamennyIslandPalace = (mesh: MeshBuilder) => {
  const colonnadeWhite = [236, 234, 226];
  const pedimentYellow = [232, 206, 140];
  placeBetween(mesh, [-616.8, 4529], [-606.6, 4548.4]);
  mesh
    .box(0, 0, 1.7, 23, 1.6, 3.6, 2, [176, 170, 160])
    .cols(-9.6, 2.7, 9.6, 2.7, 8, 1.6, 0.58, 9.6, 15, colonnadeWhite)
    .box(0, 11.2, 1.4, 22.4, 1.6, 3.6, 15, colonnadeWhite)
    .box(0, 12.8, 1.4, 23, 0.4, 4.2, 15, colonnadeWhite);
  for (let i = 0; i < 24; i++) {
    mesh.box(-10.6 + i * 0.92, 13.2, 2.9, 0.3, 0.8, 0.3, 15, colonnadeWhite);
  }
  mesh.box(0, 14, 2.9, 22.4, 0.25, 0.45, 15, colonnadeWhite).solid(0, 1.7, 23, 3.6);
  placeBetween(mesh, [-630.6, 4559.6], [-640, 4541.6]);
  mesh
    .box(0, 0, 1.8, 18, 1.2, 4.4, 2, [176, 170, 160])
    .cols(-7.4, 3, 7.4, 3, 6, 1.2, 0.58, 9.8, 15, colonnadeWhite)
    .box(0, 11, 1.5, 17, 1.5, 3.8, 15, colonnadeWhite)
    .addPediment(0, 12.5, 1.5, 17.4, 3.2, 4.2, 15, pedimentYellow)
    .solid(0, 1.8, 18, 4.4);
};
