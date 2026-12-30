import { PI, abs, sin, sqrt } from '../car-interior.ts';
import { blackPlastic, chrome, trimBeige } from './colors.ts';
import { setPaint } from './cockpit-mesh.ts';
import { addBeveledBox, addRevolved, addSurface, addTube } from './shapes.ts';
import { makeTransform } from './vectors.ts';
import type { CockpitMesh } from './cockpit-mesh.ts';

/** x рамы двери на высоте y: борт заваливается внутрь к крыше */
const pillarFrameX = (y: number, side: number) => side * (0.672 - (y - 0.93) * 0.24);

function addFrontDoorCard(mesh: CockpitMesh, side: number) {
  setPaint(mesh, [0.07, 0.046, 0.034], 1);
  addSurface(
    mesh,
    (u: number, v: number) => {
      const y = 0.27 + v * 0.65;
      return [side * (0.71 - 0.035 * v ** 3), y, -0.6 + u * 1];
    },
    1,
    8,
    [0, 3, 1, 3],
  );
  setPaint(mesh, [0.095, 0.062, 0.044], 1);
  mesh.partTransform = makeTransform([side * 0.697, 0.665, -0.12], 0, (-side * PI) / 2);
  addBeveledBox(mesh, [0, 0, 0], [0.36, 0.13, 0.012], 0.012);
  mesh.partTransform = null;
  for (let slitIndex = 0; slitIndex < 7; slitIndex++) {
    setPaint(mesh, [0.05, 0.033, 0.025], 0);
    addBeveledBox(mesh, [side * 0.683, 0.665, -0.42 + slitIndex * 0.1], [0.003, 0.11, 0.0025], 0.001);
  }
  setPaint(mesh, blackPlastic, 0);
  addBeveledBox(mesh, [side * 0.665, 0.915, -0.11], [0.035, 0.014, 0.5], 0.01);
  setPaint(mesh, chrome, 3);
  addBeveledBox(mesh, [side * 0.673, 0.931, -0.11], [0.006, 0.003, 0.5], 0.002);
  setPaint(mesh, blackPlastic, 0);
  addBeveledBox(mesh, [side * 0.655, 0.725, 0.02], [0.035, 0.018, 0.15], 0.014);
}

function addDoorHandles(mesh: CockpitMesh, side: number) {
  setPaint(mesh, chrome, 3);
  mesh.partTransform = makeTransform([side * 0.678, 0.8, -0.27], 0, (-side * PI) / 2);
  addBeveledBox(mesh, [0, 0, 0.004], [0.045, 0.017, 0.004], 0.004);
  addBeveledBox(mesh, [-side * 0.01, 0, 0.014], [0.03, 0.007, 0.004], 0.004);
  mesh.partTransform = makeTransform([side * 0.68, 0.6, -0.2], 0, (-side * PI) / 2);
  addRevolved(
    mesh,
    [
      [0, 0.022],
      [0.019, 0.02],
      [0.022, 0],
    ],
    16,
  );
  addTube(
    mesh,
    [
      [0, 0, 0.02],
      [0.05, 0.055, 0.026],
      [0.062, 0.07, 0.026],
    ],
    0.005,
    7,
  );
  setPaint(mesh, blackPlastic, 0);
  addRevolved(
    mesh,
    [
      [0, 0.056],
      [0.011, 0.053],
      [0.012, 0.03],
    ],
    12,
    [0.062, 0.07, 0],
  );
  mesh.partTransform = null;
  setPaint(mesh, blackPlastic, 0);
  addTube(
    mesh,
    [
      [side * 0.668, 0.93, 0.3],
      [side * 0.668, 0.968, 0.3],
    ],
    0.005,
    6,
  );
}

function addFrontWindowFrame(mesh: CockpitMesh, side: number) {
  setPaint(mesh, [0.03, 0.03, 0.032], 0);
  addTube(
    mesh,
    [
      [pillarFrameX(0.93, side), 0.93, -0.4],
      [pillarFrameX(1.23, side), 1.23, -0.33],
    ],
    0.007,
    6,
  );
  addTube(
    mesh,
    [
      [pillarFrameX(0.93, side), 0.93, -0.63],
      [pillarFrameX(1.29, side), 1.29, -0.2],
      [pillarFrameX(1.315, side), 1.315, -0.13],
      [pillarFrameX(1.318, side), 1.318, 0.3],
    ],
    0.011,
    6,
  );
}

function addMiddlePillar(mesh: CockpitMesh, side: number) {
  setPaint(mesh, trimBeige, 2);
  addSurface(
    mesh,
    (u: number, v: number) => {
      const y = 0.88 + v * 0.46;
      const across = u * 2 - 1;
      return [pillarFrameX(y, side) + side * 0.012 - side * 0.05 * (1 - abs(across) ** 4) ** 0.5, y, 0.41 + across * 0.062];
    },
    10,
    5,
  );
  setPaint(mesh, [0.03, 0.03, 0.032], 0);
  addBeveledBox(mesh, [side * 0.675, 0.6, 0.425], [0.02, 0.32, 0.06], 0.012);
  setPaint(mesh, [0.045, 0.045, 0.05], 0);
  mesh.partTransform = makeTransform([pillarFrameX(1.17, side) - side * 0.047, 1.17, 0.41], 0, (-side * PI) / 2);
  addBeveledBox(mesh, [0, 0, 0], [0.02, 0.032, 0.007], 0.005);
  setPaint(mesh, chrome, 3);
  addRevolved(
    mesh,
    [
      [0, 0.012],
      [0.009, 0.011],
      [0.011, 0.006],
    ],
    12,
  );
  mesh.partTransform = null;
  setPaint(mesh, [0.045, 0.045, 0.05], 0);
  addBeveledBox(mesh, [side * 0.655, 0.5, 0.41], [0.012, 0.05, 0.022], 0.005);
}

function addRearSidePanel(mesh: CockpitMesh, side: number) {
  setPaint(mesh, [0.07, 0.046, 0.034], 1);
  addSurface(
    mesh,
    (u: number, v: number) => {
      const y = 0.27 + v * 0.65;
      return [side * (0.71 - 0.035 * v ** 3), y, 0.45 + u * 0.65];
    },
    1,
    6,
    [0, 3, 1, 3],
  );
  setPaint(mesh, [0.095, 0.062, 0.044], 1);
  mesh.partTransform = makeTransform([side * 0.697, 0.665, 0.74], 0, (-side * PI) / 2);
  addBeveledBox(mesh, [0, 0, 0], [0.22, 0.13, 0.012], 0.012);
  mesh.partTransform = null;
  setPaint(mesh, blackPlastic, 0);
  addBeveledBox(mesh, [side * 0.665, 0.915, 0.77], [0.035, 0.014, 0.33], 0.01);
}

function addSillAndDoorPocket(mesh: CockpitMesh, side: number) {
  setPaint(mesh, [0.034, 0.034, 0.037], 0);
  addBeveledBox(mesh, [side * 0.69, 0.3, 0.02], [0.045, 0.022, 0.66], 0.012);
  addBeveledBox(mesh, [side * 0.69, 0.3, 0.78], [0.045, 0.022, 0.34], 0.012);
  setPaint(mesh, chrome, 3);
  addBeveledBox(mesh, [side * 0.668, 0.323, -0.1], [0.016, 0.002, 0.42], 0.001);
  setPaint(mesh, [0.05, 0.05, 0.055], 0);
  addBeveledBox(mesh, [side * 0.682, 0.43, -0.16], [0.022, 0.06, 0.27], 0.014);
  setPaint(mesh, blackPlastic, 0);
  addBeveledBox(mesh, [side * 0.675, 0.49, -0.16], [0.02, 0.004, 0.255], 0.003);
  mesh.partTransform = makeTransform([side * 0.69, 0.45, 0.255], 0, (-side * PI) / 2);
  setPaint(mesh, [0.03, 0.03, 0.033], 0);
  addRevolved(
    mesh,
    [
      [0, 0.014],
      [0.05, 0.014],
      [0.062, 0.008],
      [0.066, -0.01],
    ],
    20,
  );
  setPaint(mesh, [0.075, 0.075, 0.08], 0);
  for (let grilleRow = -3; grilleRow < 4; grilleRow++) {
    addBeveledBox(mesh, [0, grilleRow * 0.014, 0.015], [sqrt(0.05 * 0.05 - (grilleRow * 0.014) ** 2), 0.0022, 0.002], 0.001);
  }
  mesh.partTransform = null;
}

function addRearWindowFrame(mesh: CockpitMesh, side: number) {
  setPaint(mesh, [0.036, 0.036, 0.039], 0);
  addBeveledBox(mesh, [side * 0.705, 0.6, -0.71], [0.025, 0.34, 0.12], 0.012);
  setPaint(mesh, [0.07, 0.046, 0.034], 1);
  addBeveledBox(mesh, [side * 0.7, 0.6, 1.33], [0.03, 0.34, 0.27], 0.02);
  addTube(
    mesh,
    [
      [pillarFrameX(0.93, side), 0.93, 0.95],
      [pillarFrameX(1.3, side), 1.3, 0.93],
      [pillarFrameX(1.31, side), 1.31, 0.45],
    ],
    0.01,
    6,
  );
  setPaint(mesh, trimBeige, 2);
  addSurface(
    mesh,
    (u: number, v: number) => {
      const y = 0.89 + v * 0.45;
      return [pillarFrameX(y, side) * (1 - 0.1 * u * u) - side * 0.02 * sin(u * PI), y, 0.94 + u * (0.6 - v * 0.33)];
    },
    6,
    6,
  );
}

/** двери и борта: обивка, ручки, рамы окон, стойки, пороги */
export function addDoors(mesh: CockpitMesh) {
  for (const side of [-1, 1]) {
    addFrontDoorCard(mesh, side);
    addDoorHandles(mesh, side);
    addFrontWindowFrame(mesh, side);
    addMiddlePillar(mesh, side);
    addRearSidePanel(mesh, side);
    addSillAndDoorPocket(mesh, side);
    addRearWindowFrame(mesh, side);
  }
}
