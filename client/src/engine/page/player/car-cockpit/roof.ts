import { DRIVER_EYE, PI, REAR_MIRROR_POSITION, abs, max, min, sin } from '../car-interior.ts';
import { blackPlastic, chrome, rubberBlack, trimBeige } from './colors.ts';
import { setPaint } from './cockpit-mesh.ts';
import { addBeveledBox, addSurface, addTube } from './shapes.ts';
import { addScaled, makeTransform, normalize, subtract } from './vectors.ts';
import type { CockpitMesh } from './cockpit-mesh.ts';

const pillarX = (y: number, side: number) => side * (0.655 - (y - 0.92) * 0.27);
const pillarZ = (y: number) => -0.67 + (y - 0.92) * 1.2;
const roofHeight = (x: number, z: number) => 1.345 - 0.05 * (abs(x) / 0.6) ** 3 - 0.03 * max(0, -(z + 0) / 0.2) ** 2 * 0;

/** стойки лобового стекла */
export function addWindshieldPillars(mesh: CockpitMesh) {
  setPaint(mesh, [0.16, 0.155, 0.145], 2);
  for (const side of [-1, 1]) {
    addSurface(
      mesh,
      (u: number, v: number) => {
        const y = 0.9 + v * 0.44;
        return [pillarX(y, side) + side * (-0.012 + 0.05 * u), y, pillarZ(y) + 0 + 0.05 * u + 0.012 * sin(u * PI)];
      },
      4,
      6,
    );
    setPaint(mesh, rubberBlack, 0);
    addTube(
      mesh,
      [
        [pillarX(0.915, side) - side * 0.012, 0.915, pillarZ(0.915) + 0.004],
        [pillarX(1.325, side) - side * 0.012, 1.325, pillarZ(1.325) + 0.004],
      ],
      0.007,
      6,
    );
    setPaint(mesh, [0.16, 0.155, 0.145], 2);
  }
}

/** потолок с закруглениями над дверями */
export function addHeadliner(mesh: CockpitMesh) {
  setPaint(mesh, trimBeige, 2);
  addSurface(
    mesh,
    (u: number, v: number) => {
      const z = -0.185 + v * 1.36;
      const x = (u * 2 - 1) * (0.56 + 0.02 * sin(v * PI));
      const frontRound = min(1, v * 9);
      return [x, roofHeight(x, z) - 0.03 * (1 - frontRound) ** 2 - 0.03 * max(0, (v - 0.88) / 0.12) ** 2, z];
    },
    14,
    16,
  );
  for (const side of [-1, 1]) {
    addSurface(
      mesh,
      (u: number, v: number) => {
        const z = -0.15 + v * 1.3;
        return [side * (0.565 + 0.045 * u), roofHeight(0.56, z) - 0.004 - 0.055 * u * u, z];
      },
      4,
      8,
    );
  }
}

/** солнцезащитные козырьки */
export function addSunVisors(mesh: CockpitMesh) {
  for (const side of [-1, 1]) {
    mesh.partTransform = makeTransform([side * 0.3, 1.316, -0.165], -0 + 1.18);
    setPaint(mesh, [0.3, 0.29, 0.265], 1);
    addBeveledBox(mesh, [0, 0.055, 0], [0.2, 0.062, 0.009], 0.008);
    mesh.partTransform = null;
    setPaint(mesh, chrome, 3);
    addTube(
      mesh,
      [
        [side * 0.09, 1.325, -0.172],
        [side * 0.5, 1.322, -0.168],
      ],
      0.004,
      6,
    );
  }
}

/** зеркало заднего вида и плафон */
export function addRearMirror(mesh: CockpitMesh) {
  const mirrorNormal = normalize(addScaled(normalize(subtract(DRIVER_EYE, REAR_MIRROR_POSITION)), normalize([0, -0.075, 1])));
  const mirrorYaw = Math.atan2(mirrorNormal[0], mirrorNormal[2]);
  const mirrorPitch = -Math.asin(mirrorNormal[1]);
  mesh.partTransform = makeTransform(REAR_MIRROR_POSITION, mirrorPitch, mirrorYaw);
  setPaint(mesh, blackPlastic, 0);
  addBeveledBox(mesh, [0, 0, -0.016], [0.118, 0.031, 0.014], 0.012);
  setPaint(mesh, [1, 1, 1], 8);
  addSurface(mesh, (u: number, v: number) => [(u * 2 - 1) * 0.111, (v * 2 - 1) * 0.0255, 0.0005], 1, 1);
  mesh.partTransform = null;
  setPaint(mesh, blackPlastic, 0);
  addTube(
    mesh,
    [
      [REAR_MIRROR_POSITION[0], REAR_MIRROR_POSITION[1] + 0.01, REAR_MIRROR_POSITION[2] - 0.02],
      [0, 1.3, -0.215],
      [0, 1.335, -0.19],
    ],
    0.007,
    8,
  );
  setPaint(mesh, [0.5, 0.48, 0.4], 2);
  addBeveledBox(mesh, [0, 1.336, 0.42], [0.05, 0.008, 0.03], 0.006);
}
