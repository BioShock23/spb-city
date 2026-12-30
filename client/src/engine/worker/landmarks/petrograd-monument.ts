import { PI, roundPlazaCenter } from '../../shared/city/garden-plantings.ts';
import type { MeshBuilder } from '../../shared/geometry/mesh-builder.ts';

const monumentGranite = [114, 90, 76];

const monumentPaving = [150, 140, 132];

const monumentBronze = [62, 70, 62];

/** фигура на постаменте и камень рядом, какой памятник не ясно */
export function addPetrogradMonument(mesh: MeshBuilder) {
  mesh.at(roundPlazaCenter[0], roundPlazaCenter[1], 35.2 - 90);
  const octagon = {
    segments: 8,
    flat: 1,
    startAngle: PI / 8,
  };
  mesh
    .lathe(
      0,
      0,
      0,
      [
        [6.2, 0],
        [6.2, 0.3],
        [5.8, 0.36],
        [0.1, 0.37],
      ],
      2,
      monumentPaving,
      {
        segments: 32,
      },
    )
    .lathe(
      0,
      0.36,
      0,
      [
        [3, 0],
        [3, 1],
        [2.8, 1.12],
        [0.1, 1.13],
      ],
      16,
      monumentGranite,
      octagon,
    );
  mesh
    .box(0, 1.48, 0, 2.7, 0.5, 2.7, 16, monumentGranite)
    .box(0, 1.98, 0, 2.3, 0.2, 2.3, 16, monumentGranite)
    .beam(0, 2.18, 0, 0, 5.3, 0, 1, 1, 0.86, 0.86, 16, monumentGranite)
    .box(0, 5.3, 0, 2.05, 0.22, 2.05, 16, monumentGranite)
    .box(0, 5.52, 0, 1.6, 0.4, 1.6, 16, monumentGranite)
    .round(0, 0, 3);
  mesh.man(0, 5.92, 0, 2.35, 23, monumentBronze);
  mesh
    .at(-438.8, 3153.2, 20)
    .tube(
      [
        [-1, 0.1, 0, 0.3, 0.45],
        [-0.45, 0.45, 0, 0.75, 0.55],
        [0.1, 0.62, 0, 0.95, 0.58],
        [0.65, 0.4, 0, 0.6, 0.5],
        [1.05, 0.1, 0, 0.25, 0.35],
      ],
      2,
      [136, 134, 130],
      {
        segments: 7,
        sub: 2,
      },
    )
    .solid(0, 0, 2, 1);
  return mesh;
}
