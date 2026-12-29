// @ts-nocheck
import { createStationRandom, metroStationState, randomPassengerColors } from './kit.ts';
import { StationMeshBuilder } from './station-mesh-builder.ts';

/** наземная станция: платформа, пути, навес, тоннели */
export function buildGroundStation() {
  metroStationState.stationRandom = createStationRandom();
  const mesh = new StationMeshBuilder();
  const white = [1, 1, 1];
  const gold = [0.55, 0.38, 0.12];
  const steel = [0.42, 0.44, 0.47];
  const darkPaint = [0.1, 0.115, 0.135];
  mesh.quad(
    [
      [-9.5, 0, -60],
      [9.5, 0, -60],
      [9.5, 0, 64],
      [-9.5, 0, 64],
    ],
    [0, 1, 0],
    2,
    white,
    [
      [-9.5, -60],
      [9.5, -60],
      [9.5, 64],
      [-9.5, 64],
    ],
  );
  mesh.quad(
    [
      [-95, -1.4, -445],
      [95, -1.4, -445],
      [95, -1.4, 445],
      [-95, -1.4, 445],
    ],
    [0, 1, 0],
    31,
    white,
  );
  for (const side of [1, -1]) {
    mesh.quad(
      [
        [side * 9.5, -1.4, -60],
        [side * 9.5, -1.4, 60],
        [side * 9.5, 0, 60],
        [side * 9.5, 0, -60],
      ],
      [side, 0, 0],
      9,
      [0.3, 0.3, 0.3],
    );
    mesh.quad(
      [
        [side * 8.9, -1.25, -440],
        [side * 14.2, -1.25, -440],
        [side * 14.2, -1.25, 440],
        [side * 8.9, -1.25, 440],
      ],
      [0, 1, 0],
      9,
      [0.24, 0.22, 0.2],
      [
        [0, -440],
        [4.6, -440],
        [4.6, 440],
        [0, 440],
      ],
    );
    for (const railOffset of [-0.76, 0.76]) {
      mesh.box(side * (11.35 + railOffset), -1.25, 0, 0.07, 0.16, 880, 5, [0.4, 0.4, 0.42]);
    }
    mesh.box(side * 13.1, -0.95, 0, 0.12, 0.14, 880, 5, [0.35, 0.28, 0.08]);
    mesh.quad(
      [
        [side * 8.78, 0.006, -60],
        [side * 8.96, 0.006, -60],
        [side * 8.96, 0.006, 60],
        [side * 8.78, 0.006, 60],
      ],
      [0, 1, 0],
      16,
      [0.85, 0.82, 0.72],
    );
    for (let fence = 0; fence < 88; fence++) {
      const fenceZ = -435 + fence * 10;
      mesh.box(side * 14.9, -1.4, fenceZ, 0.14, 2.5, 9.8, 32, [0.42, 0.41, 0.39]);
      mesh.box(side * 14.86, -1.4, fenceZ + 4.95, 0.26, 2.62, 0.28, 32, [0.36, 0.35, 0.34]);
    }
    for (let glazing = 0; glazing < 6; glazing++) {
      const glazingZ = -50 + glazing * 20;
      mesh.box(side * 13.75, 1.22, glazingZ, 0.07, 1.1, 8.2, 5, [0.74, 0.75, 0.76]);
      for (const postOffset of [-3.6, 3.6]) {
        mesh.box(side * 13.8, -1.3, glazingZ + postOffset, 0.1, 2.6, 0.1, 5, darkPaint);
      }
      mesh.quad(
        [
          [side * 13.7, 1.36, glazingZ - side * 3.5],
          [side * 13.7, 1.36, glazingZ + side * 3.5],
          [side * 13.7, 2.2, glazingZ + side * 3.5],
          [side * 13.7, 2.2, glazingZ - side * 3.5],
        ],
        [-side, 0, 0],
        8,
        gold,
        [
          [0, 0],
          [1, 0],
          [1, 1],
          [0, 1],
        ],
      );
    }
    for (let column = 0; column < 20; column++) {
      const columnZ = -57 + column * 6;
      mesh.lathe(
        side * 5,
        0,
        columnZ,
        [
          [0.3, 0],
          [0.3, 0.12],
          [0.17, 0.2],
          [0.16, 4.75],
        ],
        5,
        steel,
        16,
      );
      mesh.box(side * 8.2, 4.62, columnZ, 12.6, 0.26, 0.22, 5, darkPaint);
      mesh.box(side * 3, 4.74, columnZ + 3, 0.16, 0.07, 3.2, 4, [1, 0.93, 0.8]);
      mesh.box(side * 3, 4.81, columnZ + 3, 0.3, 0.06, 3.4, 5, darkPaint);
      mesh.box(side * 8.1, 4.74, columnZ + 3, 0.16, 0.07, 3.2, 4, [1, 0.93, 0.8]);
      mesh.box(side * 8.1, 4.81, columnZ + 3, 0.3, 0.06, 3.4, 5, darkPaint);
    }
    mesh.box(side * 14.5, 4.82, 0, 0.16, 0.62, 120.6, 5, [0.05, 0.16, 0.4]);
    for (let bench = 0; bench < 9; bench++) {
      const benchZ = -48 + bench * 12;
      mesh.box(side * 4.9, 0.42, benchZ, 0.5, 0.07, 2.6, 11, [0.26, 0.13, 0.06]);
      for (const legOffset of [-1, 1]) {
        mesh.box(side * 4.9, 0, benchZ + legOffset, 0.4, 0.42, 0.12, 5, [0.12, 0.1, 0.08]);
      }
      if (metroStationState.stationRandom() < 0.6) {
        mesh.man(
          side * 4.72,
          0.02,
          benchZ + (metroStationState.stationRandom() - 0.5) * 1.5,
          (-side * Math.PI) / 2,
          randomPassengerColors(),
          {
            sit: 1,
          },
        );
      }
    }
    for (let lampRow = 0; lampRow < 2; lampRow++) {
      for (const lampEnd of [1, -1]) {
        const lampZ = lampEnd * (82 + lampRow * 24);
        mesh.lathe(
          side * 15.6,
          -1.4,
          lampZ,
          [
            [0.16, 0],
            [0.09, 10],
          ],
          5,
          steel,
          8,
        );
        mesh.box(side * 14.6, 8.5, lampZ, 2.1, 0.09, 0.1, 5, steel);
        mesh.box(side * 13.8, 8.4, lampZ, 0.8, 0.1, 0.3, 4, [1, 0.86, 0.62]);
      }
    }
  }
  mesh.quad(
    [
      [-14.5, 5, -60.2],
      [14.5, 5, -60.2],
      [14.5, 5, 60.2],
      [-14.5, 5, 60.2],
    ],
    [0, -1, 0],
    33,
    [0.5, 0.52, 0.54],
    [
      [-14.5, -60],
      [14.5, -60],
      [14.5, 60],
      [-14.5, 60],
    ],
  );
  mesh.quad(
    [
      [-14.6, 5.42, -60.3],
      [14.6, 5.42, -60.3],
      [14.6, 5.42, 60.3],
      [-14.6, 5.42, 60.3],
    ],
    [0, 1, 0],
    5,
    [0.2, 0.21, 0.22],
  );
  for (const boardEnd of [1, -1]) {
    mesh.box(0, 4.82, boardEnd * 60.2, 29, 0.62, 0.16, 5, [0.05, 0.16, 0.4]);
  }
  for (const buildingEnd of [1, -1]) {
    const wallColor = [0.4, 0.38, 0.35];
    mesh.box(0, 0, buildingEnd * 66, 18.6, 4.95, 12, 32, wallColor);
    mesh.box(0, 4.95, buildingEnd * 66, 19, 0.3, 12.4, 5, darkPaint);
  }
  mesh.quad(
    [
      [-3.4, 2.75, -59.95],
      [3.4, 2.75, -59.95],
      [3.4, 3.6, -59.95],
      [-3.4, 3.6, -59.95],
    ],
    [0, 0, 1],
    8,
    gold,
    [
      [0, 0],
      [1, 0],
      [1, 1],
      [0, 1],
    ],
    1,
  );
  for (const doorX of [-3.9, -2.1, 0, 2.1, 3.9]) {
    mesh.box(doorX, 0, 59.94, 1.7, 2.5, 0.08, 34, [0.1, 0.13, 0.15]);
    mesh.box(doorX, 1.02, 59.86, 0.9, 0.05, 0.06, 5, [0.5, 0.5, 0.52]);
    for (const frameOffset of [-0.9, 0.9]) {
      mesh.box(doorX + frameOffset, 0, 59.92, 0.09, 2.6, 0.14, 5, darkPaint);
    }
    mesh.box(doorX, 2.5, 59.92, 1.9, 0.1, 0.14, 5, darkPaint);
  }
  mesh.box(0, 3.2, 59.8, 3.5, 0.55, 0.12, 5, [0.05, 0.05, 0.06]);
  mesh.quad(
    [
      [-1.7, 3.22, 59.72],
      [1.7, 3.22, 59.72],
      [1.7, 3.73, 59.72],
      [-1.7, 3.73, 59.72],
    ],
    [0, 0, -1],
    17,
    white,
    [
      [1, 0],
      [0, 0],
      [0, 1],
      [1, 1],
    ],
  );
  for (const tunnelEnd of [1, -1]) {
    const tunnelZ = tunnelEnd * 284;
    const stoneColor = [0.4, 0.38, 0.35];
    const shadowColor = [0.3, 0.3, 0.3];
    mesh.box(0, -1.4, tunnelZ, 17, 4.7, 312, 31, white);
    for (const trackSide of [1, -1]) {
      mesh.box(trackSide * 8.6, -1.4, tunnelZ, 0.5, 4.8, 312, 35, shadowColor);
      mesh.box(trackSide * 14.45, -1.4, tunnelZ, 0.5, 4.8, 312, 35, shadowColor);
      mesh.box(trackSide * 11.5, 3.4, tunnelZ, 6.4, 0.4, 312, 35, shadowColor);
      mesh.box(trackSide * 11.5, 3.8, tunnelZ, 6.4, 0.12, 312, 31, white);
      mesh.box(trackSide * 27.7, -1.4, tunnelZ, 26, 5.3, 312, 31, white);
      mesh.box(trackSide * 11.5, 3.3, tunnelEnd * 127.8, 7.6, 1.3, 0.7, 32, stoneColor);
      for (const pierX of [8.2, 14.9]) {
        mesh.box(trackSide * pierX, -1.4, tunnelEnd * 127.8, 0.9, 6, 0.8, 32, stoneColor);
      }
      for (let tunnelLamp = 0; tunnelLamp < 31; tunnelLamp++) {
        mesh.box(trackSide * 14.1, 2.35, tunnelEnd * (133 + tunnelLamp * 10), 0.1, 0.14, 0.5, 4, [1, 0.8, 0.5]);
      }
    }
  }
  {
    const addSkyQuad = (corners: number[][], normal: number[]) => mesh.quad(corners, normal, 30, white);
    for (const wallSide of [1, -1]) {
      addSkyQuad(
        [
          [wallSide * 94, -2, -444],
          [wallSide * 94, -2, 444],
          [wallSide * 94, 96, 444],
          [wallSide * 94, 96, -444],
        ],
        [-wallSide, 0, 0],
      );
      addSkyQuad(
        [
          [-94, -2, wallSide * 444],
          [94, -2, wallSide * 444],
          [94, 96, wallSide * 444],
          [-94, 96, wallSide * 444],
        ],
        [0, 0, -wallSide],
      );
    }
    addSkyQuad(
      [
        [-94, 96, -444],
        [94, 96, -444],
        [94, 96, 444],
        [-94, 96, 444],
      ],
      [0, -1, 0],
    );
  }
  return mesh;
}
