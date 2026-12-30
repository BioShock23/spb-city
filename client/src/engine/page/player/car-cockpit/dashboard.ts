import { abs } from '../car-interior.ts';
import { blackPlastic, chrome } from './colors.ts';
import { setPaint } from './cockpit-mesh.ts';
import { addBeveledBox, addExtrudedProfile, addSurface } from './shapes.ts';
import type { CockpitMesh } from './cockpit-mesh.ts';

/** передняя панель и козырёк над приборами */
export function addDashboard(mesh: CockpitMesh) {
  setPaint(mesh, blackPlastic, 0);
  for (const [xFrom, xTo] of [
    [-0.69, -0.618],
    [-0.102, 0.69],
  ]) {
    addExtrudedProfile(
      mesh,
      [
        [0.893, -0.68],
        [0.905, -0.6],
        [0.907, -0.5],
        [0.902, -0.43],
        [0.888, -0.405],
        [0.868, -0.396],
        [0.835, -0.4],
        [0.822, -0.408],
        [0.822, -0.6],
      ],
      xFrom,
      xTo,
      1,
    );
  }
  addExtrudedProfile(
    mesh,
    [
      [0.822, -0.408],
      [0.8, -0.425],
      [0.68, -0.44],
      [0.655, -0.45],
      [0.63, -0.5],
      [0.6, -0.62],
      [0.6, -0.76],
    ],
    -0.69,
    0.69,
    1,
  );
  setPaint(mesh, chrome, 3);
  addBeveledBox(mesh, [0.12, 0.818, -0.4075], [0.52, 0.0035, 0.003], 0.002);
  setPaint(mesh, blackPlastic, 0);
  addSurface(
    mesh,
    (u: number, v: number) => {
      const across = u * 2 - 1;
      const edgeFalloff = 1 - abs(across) ** 5;
      return [
        -0.36 + across * 0.262,
        0.9 + (0.1 - 0.014 * v) * edgeFalloff ** 0.5 * (0.9 + 0.1 * v),
        -0.62 + v * 0.265 + 0.012 * v * across * across,
      ];
    },
    22,
    8,
  );
  addSurface(
    mesh,
    (u: number, v: number) => {
      const across = u * 2 - 1;
      const edgeFalloff = 1 - abs(across) ** 5;
      return [
        -0.36 + across * (0.262 - 0.012 * v),
        0.9 + 0.086 * edgeFalloff ** 0.5 - 0.012 * v * edgeFalloff - 0,
        -0.355 - 0.075 * v + 0.012 * across * across,
      ];
    },
    22,
    3,
  );
}
