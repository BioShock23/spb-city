import { PI, abs, min, sin } from '../car-interior.ts';
import { blackPlastic, chrome, trimBeige } from './colors.ts';
import { setPaint } from './cockpit-mesh.ts';
import { addBeveledBox, addRevolved, addSurface, addTube } from './shapes.ts';
import { makeTransform } from './vectors.ts';
import type { CockpitMesh } from './cockpit-mesh.ts';

/** подголовники передних кресел */
export function addHeadrests(mesh: CockpitMesh) {
  for (const seatX of [-0.36, 0.36]) {
    setPaint(mesh, [0.11, 0.072, 0.05], 1);
    mesh.partTransform = makeTransform([seatX, 1.135, 0.665], -0.2);
    addBeveledBox(mesh, [0, 0, 0], [0.125, 0.056, 0.035], 0.028);
    mesh.partTransform = null;
    setPaint(mesh, chrome, 3);
    for (const side of [-1, 1]) {
      addTube(
        mesh,
        [
          [seatX + side * 0.06, 1.03, 0.655],
          [seatX + side * 0.06, 1.1, 0.66],
        ],
        0.005,
        6,
      );
    }
  }
}

/** задний диван */
export function addRearSeat(mesh: CockpitMesh) {
  setPaint(mesh, [0.12, 0.078, 0.053], 1);
  addSurface(
    mesh,
    (u: number, v: number) => {
      const across = u * 2 - 1;
      return [across * 0.69, 0.47 + 0.09 * (1 - abs(across) ** 10) ** 0.5 + 0.02 * v, 0.82 + v * 0.46];
    },
    14,
    4,
    [0, 0, 2, 1],
  );
  addSurface(
    mesh,
    (u: number, v: number) => {
      const across = u * 2 - 1;
      const angle = (v * PI) / 2;
      return [
        across * 0.69,
        0.29 + 0.18 * sin(angle) + 0.09 * (1 - abs(across) ** 10) ** 0.5 * v ** 4,
        0.84 - 0.045 * sin(v * PI) - 0.02 * v,
      ];
    },
    14,
    5,
    [0, 2.5, 1, 2.5],
  );
  addSurface(
    mesh,
    (u: number, v: number) => {
      const across = u * 2 - 1;
      return [
        across * 0.685,
        0.48 + v * 0.47,
        1.2 + v * 0.14 - 0.07 * (1 - abs(across) ** 10) ** 0.5 * sin(min(1, v * 1.02) * PI * 0.62 + 0.3),
      ];
    },
    16,
    7,
    [0, 0, 2, 1],
  );
}

/** полка с динамиками и стойки заднего стекла */
export function addRearShelf(mesh: CockpitMesh) {
  setPaint(mesh, [0.05, 0.045, 0.04], 2);
  addSurface(mesh, (u: number, v: number) => [(u * 2 - 1) * 0.7, 0.95 - 0.012 * v, 1.3 + v * 0.3], 2, 1);
  addSurface(mesh, (u: number, v: number) => [(u * 2 - 1) * 0.74, 0.28 + v * 0.68, 1.585], 1, 1);
  for (const side of [-1, 1]) {
    setPaint(mesh, blackPlastic, 0);
    mesh.partTransform = makeTransform([side * 0.42, 0.947, 1.42], -PI / 2);
    addRevolved(
      mesh,
      [
        [0, 0.012],
        [0.06, 0.012],
        [0.075, 0],
      ],
      20,
    );
    mesh.partTransform = null;
  }
  setPaint(mesh, trimBeige, 2);
  for (const side of [-1, 1]) {
    addSurface(
      mesh,
      (u: number, v: number) => {
        const y = 0.93 + v * 0.4;
        return [side * (0.63 - (y - 0.93) * 0.3 - 0.05 * u), y, 1.5 - (y - 0.92) * 0.7 - 0.05 * (1 - u)];
      },
      2,
      4,
    );
  }
  addSurface(mesh, (u: number, v: number) => [(u * 2 - 1) * 0.58, 1.28 + 0.06 * v, 1.22 - v * 0.16], 4, 3);
}
