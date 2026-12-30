import { halfBeam, portholeColor } from './kit.ts';
import type { MeshBuilder } from '../../../../../shared/geometry/mesh-builder.ts';

const hullDark = [112, 122, 128];

/** сечения корпуса от кормы к носу */
const buildHullSection = (from: number, to: number, deckHeight: number, steps: number) => {
  const stations = [];
  for (let i = 0; i <= steps; i++) {
    const along = from + ((to - from) * i) / steps;
    const width = Math.max(0.12, halfBeam(along));
    stations.push([
      along,
      width,
      along > 40 ? width + (along - 40) * 0.03 : width * 0.97,
      deckHeight + (along > 30 ? (along - 30) * 0.02 : 0),
    ]);
  }
  return stations;
};

/** корпус из трёх частей с тараном на носу */
export const addHull = (mesh: MeshBuilder) => {
  mesh
    .hull(buildHullSection(-61, -21, 5.5, 14), -2.1, hullDark)
    .hull(buildHullSection(-21, 34, 7, 10), -2.1, hullDark)
    .hull(buildHullSection(34, 61.2, 9, 14), -2.1, hullDark)
    .tube(
      [
        [52, -3.6, 0, 1.2, 0.5],
        [62.6, -3.4, 0, 0.7, 0.3],
        [64.4, -3.2, 0, 0.2, 0.12],
      ],
      40,
      [60, 84, 76],
      {
        segments: 8,
      },
    );
};

/** иллюминаторы вдоль борта */
export const addPortholes = (mesh: MeshBuilder, side: number) => {
  for (let i = 0; i < 42; i++) {
    const along = -52 + i * 2.6;
    const z = side * (halfBeam(along) * 0.99 + 0.02);
    mesh.bar(along, 1.4, z, along, 1.4, z + side * 0.06, 0.24, 18, portholeColor, 0.02);
    if (along > -20 && i % 2) {
      mesh.bar(
        along,
        4.3,
        side * (halfBeam(along) * 0.975 + 0.03),
        along,
        4.3,
        side * (halfBeam(along) * 0.975 + 0.09),
        0.24,
        18,
        portholeColor,
        0.02,
      );
    }
  }
};

/** леера вдоль борта */
export const addSideRailings = (mesh: MeshBuilder, side: number) => {
  mesh
    .rail(
      [
        [-60, 1.6],
        [-54, 3.4],
        [-48, 5],
        [-40, 6.2],
        [-30, 6.8],
        [-21, 6.9],
      ].map(([x, z]) => [x, side * z]),
      5.5,
    )
    .rail(
      [
        [-21, 6.9],
        [0, 7.1],
        [20, 7],
        [34, 6.4],
      ].map(([x, z]) => [x, side * z]),
      7,
    )
    .rail(
      [
        [34, 6.4],
        [42, 5.8],
        [50, 4.7],
        [56, 2.8],
        [60.5, 0.5],
      ].map(([x, z]) => [x, side * z]),
      9.3,
    );
};
