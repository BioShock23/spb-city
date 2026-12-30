import { PI, cos, sin } from '../car-interior.ts';
import { addVertex, setPaint } from './cockpit-mesh.ts';
import { addDecal } from './flat-shapes.ts';
import { addBeveledBox, addSurface, addTube } from './shapes.ts';
import { makeTransform } from './vectors.ts';
import type { CockpitMesh } from './cockpit-mesh.ts';

/** ремень водителя с замком */
export function addSeatBelt(mesh: CockpitMesh) {
  setPaint(mesh, [0.02, 0.02, 0.022], 2);
  addSurface(
    mesh,
    (u: number, v: number) => {
      const beltCenter = [-0.552 + 0.464 * v, 1.15 - 0.53 * v, 0.405 - 0.045 * v];
      return [beltCenter[0] + (u - 0.5) * 0.03, beltCenter[1] + (u - 0.5) * 0.03, beltCenter[2] - 0.02 * sin(v * PI)];
    },
    1,
    8,
  );
  setPaint(mesh, [0.03, 0.03, 0.033], 0);
  mesh.partTransform = makeTransform([-0.075, 0.585, 0.36], 0, 0, 0.6);
  addBeveledBox(mesh, [0, 0, 0], [0.017, 0.034, 0.011], 0.006);
  setPaint(mesh, [0.5, 0.02, 0.015], 0);
  addBeveledBox(mesh, [0, 0.026, 0.008], [0.011, 0.006, 0.005], 0.002);
  mesh.partTransform = null;
}

/** записка на панели и пончик на салфетке */
export function addDashboardClutter(mesh: CockpitMesh) {
  mesh.partTransform = makeTransform([0.33, 0.938, -0.47], -0.62, -0.42, 0.05);
  setPaint(mesh, [1, 1, 1], 6);
  addDecal(mesh, [0, 0, 0], 0.052, 0.039, 'stickyNote');
  mesh.partTransform = null;
  setPaint(mesh, [0.62, 0.6, 0.56], 2);
  mesh.partTransform = makeTransform([0.03, 0.909, -0.5], -PI / 2 + 0.02, 0, 0.4);
  addSurface(mesh, (u: number, v: number) => [(u * 2 - 1) * 0.055, (v * 2 - 1) * 0.05, 0.004 * sin(u * 9) * sin(v * 7)], 6, 6);
  mesh.partTransform = null;
  const donutPath = [];
  for (let k = 0; k < 22; k++) {
    const angle = (k / 22) * 2 * PI;
    donutPath.push([0.03 + sin(angle) * 0.023, 0.927, -0.5 + cos(angle) * 0.023]);
  }
  setPaint(mesh, [0.5, 0.27, 0.1], 2);
  addTube(mesh, donutPath, 0.0155, 10, 1);
  setPaint(mesh, [0.85, 0.84, 0.8], 2);
  for (let k = 0; k < 22; k++) {
    donutPath[k][1] += 0.0035;
  }
  addTube(mesh, donutPath, 0.0137, 10, 1);
}

/** ёлочка на зеркале: деталь 7, она качается */
export function addAirFreshener(mesh: CockpitMesh) {
  mesh.partId = 7;
  setPaint(mesh, [0.5, 0.5, 0.45], 2);
  addTube(
    mesh,
    [
      [0, 0, 0],
      [0, -0.045, 0],
    ],
    0.0008,
    4,
  );
  setPaint(mesh, [0.02, 0.24, 0.06], 2);
  for (const side of [-1, 1]) {
    const treeVertices = [
      [0, -0.043],
      [0.012, -0.062],
      [0.007, -0.062],
      [0.02, -0.083],
      [0.012, -0.083],
      [0.029, -0.108],
      [0.005, -0.108],
      [0.005, -0.12],
      [-0.005, -0.12],
      [-0.005, -0.108],
      [-0.029, -0.108],
      [-0.012, -0.083],
      [-0.02, -0.083],
      [-0.007, -0.062],
      [-0.012, -0.062],
    ].map((outlinePoint) => addVertex(mesh, [outlinePoint[0], outlinePoint[1], side * 0.0012], [0, 0, side]));
    for (const triangle of [
      [0, 1, 14],
      [2, 3, 12],
      [2, 12, 13],
      [4, 5, 10],
      [4, 10, 11],
      [6, 7, 8],
      [6, 8, 9],
    ]) {
      for (const cornerIndex of triangle) {
        mesh.indices.push(treeVertices[cornerIndex]);
      }
    }
  }
  setPaint(mesh, [0.85, 0.8, 0.3], 2);
  addBeveledBox(mesh, [0, -0.098, 0], [0.014, 0.004, 0.002], 0.001);
  mesh.partId = 0;
}
