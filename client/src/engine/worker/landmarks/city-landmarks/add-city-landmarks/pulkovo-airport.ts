import { vectorLength } from '../../../../shared/math/vector-length.ts';
import { plasterWhite } from './colors.ts';
import type { MeshBuilder } from '../../../../shared/geometry/mesh-builder.ts';

const airportRunways = [
  [-5430, -15503, -1840, -16569],
  [-3921, -14408, -694, -15369],
];

/** аэропорт Пулково и самолёты на стоянке */
export function addPulkovoAirport(mesh: MeshBuilder) {
  const parkedPlanes = [
    [-2712, -15634, -17],
    [-2790, -15644, 5],
    [-2779, -15579, -42],
    [-2820, -15682, 42],
    [-2762, -15535, 101],
    [-2826, -15755, -32],
    [-2748, -15490, 105],
    [-2852, -15577, -88],
    [-2833, -15524, -100],
    [-2878, -15672, -93],
    [-2840, -15801, 102],
    [-2748, -15427, -5],
    [-2806, -15427, -94],
    [-2897, -15716, 179],
    [-2882, -15836, 106],
    [-2916, -15761, 157],
    [-2921, -15553, 161],
    [-2863, -15886, 104],
    [-2902, -15491, 162],
    [-2949, -15648, 164],
    [-2977, -15541, -3],
    [-2964, -15699, 163],
  ];
  const liveries = [
    [196, 40, 44],
    [30, 64, 140],
    [36, 132, 86],
    [232, 120, 30],
    [40, 120, 190],
  ];
  parkedPlanes.forEach(([x, y, turn], i) => mesh.at(x, y, turn).plane(liveries[(i * 7) % 5]));
  for (const [x1, y1, x2, y2] of airportRunways) {
    const runwayLength = vectorLength(x2 - x1, y2 - y1);
    mesh.at((x1 + x2) / 2, (y1 + y2) / 2, (Math.atan2(y2 - y1, x2 - x1) * 180) / Math.PI);
    for (let x = -runwayLength / 2 + 130; x < runwayLength / 2 - 130; x += 60) {
      mesh.box(x, 0.02, 0, 30, 0.24, 0.9, 15, plasterWhite);
    }
    for (const end of [1, -1]) {
      for (let i = 0; i < 12; i++) {
        mesh.box(end * (runwayLength / 2 - 22), 0.02, (i - 5.5) * 4.4 + (i > 5 ? 1 : -1), 30, 0.24, 1.9, 15, plasterWhite);
      }
      for (const side of [1, -1]) {
        mesh.box(end * (runwayLength / 2 - 400), 0.02, side * 9, 55, 0.24, 7, 15, plasterWhite);
      }
      for (let i = 0; i < 11; i++) {
        mesh.box((end * runwayLength) / 2, 0, (i - 5) * 5.6, 0.4, 0.5, 0.4, 19, [80, 255, 120]);
      }
    }
    for (let x = -runwayLength / 2; x <= runwayLength / 2; x += 60) {
      for (const side of [1, -1]) {
        mesh.box(x, 0, side * 30.5, 0.4, 0.5, 0.4, 19, [255, 236, 190]);
      }
    }
  }
}
