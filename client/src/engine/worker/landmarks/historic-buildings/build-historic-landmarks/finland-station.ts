import { plinthGranite, whiteStone } from '../kit.ts';
import type { MeshBuilder } from '../../../../shared/geometry/mesh-builder.ts';

/** башня с часами и шпилем */
const addClockTower = (mesh: MeshBuilder) => {
  mesh.at(2233.6, 1848.4, -16);
  const towerStone = [214, 210, 200];
  mesh
    .box(0, 0, 0, 8, 33, 8, 15, towerStone)
    .box(0, 10, 0, 6, 22, 8.2, 18, [90, 104, 112])
    .box(0, 10, 0, 8.2, 22, 6, 18, [90, 104, 112])
    .box(0, 33, 0, 9.4, 1, 9.4, 15, whiteStone)
    .box(0, 34, 0, 6.4, 4, 6.4, 15, towerStone)
    .lathe(
      0,
      38,
      0,
      [
        [3, 0],
        [0.6, 3],
        [0.12, 17],
      ],
      17,
      [170, 174, 176],
      {
        segments: 8,
      },
    );
  for (const side of [1, -1]) {
    mesh
      .lathe(
        0,
        0,
        0,
        [
          [0.01, 0],
          [0.01, 0.01],
        ],
        15,
        towerStone,
        {
          segments: 3,
        },
      )
      .box(0, 34.7, side * 3.3, 2.8, 2.8, 0.1, 19, [236, 232, 214])
      .box(side * 3.3, 34.7, 0, 0.1, 2.8, 2.8, 19, [236, 232, 214])
      .bar(0, 36.1, side * 3.4, 0, 37.2, side * 3.4, 0.13, 9, [24, 24, 26])
      .bar(0, 36.1, side * 3.4, 0.75, 36.5, side * 3.4, 0.17, 9, [24, 24, 26])
      .bar(side * 3.4, 36.1, 0, side * 3.4, 37.2, 0, 0.13, 9, [24, 24, 26])
      .bar(side * 3.4, 36.1, 0, side * 3.4, 36.5, 0.75, 0.17, 9, [24, 24, 26]);
  }
};

/** стеклянный фасад с козырьком */
const addStationFront = (mesh: MeshBuilder) => {
  mesh.at(2262.3, 1832.4, -15.8);
  const stationStone = [222, 216, 202];
  const canopyStone = [196, 188, 172];
  mesh
    .box(0, 0.6, 0.5, 86, 9.4, 0.3, 18, [86, 104, 114])
    .box(0, 0, 0.9, 88, 0.6, 2.2, 2, plinthGranite)
    .box(0, 10, 0.6, 90, 1.7, 2.2, 15, stationStone)
    .box(0, 11.7, 0.6, 91, 0.35, 2.8, 15, whiteStone);
  for (let i = 0; i <= 20; i++) {
    mesh.box(-43 + i * 4.3, 0.6, 1.1, 0.75, 9.4, 1.3, 15, stationStone);
  }
  for (let i = 0; i < 20; i++) {
    mesh
      .box(-40.85 + i * 4.3, 5.2, 0.72, 3.5, 0.16, 0.18, 17, [120, 122, 120])
      .box(-40.85 + i * 4.3, 0.6, 0.72, 0.1, 9.4, 0.18, 17, [120, 122, 120]);
  }
  mesh.box(0, 3.5, 3.2, 34, 0.4, 4.6, 15, canopyStone);
  for (const x of [-15, -5, 5, 15]) {
    mesh.box(x, 0, 5, 0.32, 3.5, 0.32, 17, [110, 112, 112]);
  }
  for (let i = 0; i < 6; i++) {
    mesh.box(-12.5 + i * 5, 0.05, 0.9, 2.6, 3.1, 0.4, 18, [50, 60, 66]);
  }
};

/** Финляндский вокзал */
export const addFinlandStation = (mesh: MeshBuilder) => {
  addClockTower(mesh);
  addStationFront(mesh);
};
