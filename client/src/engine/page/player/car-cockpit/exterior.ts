import { DRIVER_EYE, abs, cos, min, sin } from '../car-interior.ts';
import { bodyRed, chrome, rubberBlack } from './colors.ts';
import { setPaint } from './cockpit-mesh.ts';
import { addBeveledBox, addRevolved, addSurface, addTube } from './shapes.ts';
import { addScaled, makeTransform, normalize, subtract } from './vectors.ts';
import type { CockpitMesh } from './cockpit-mesh.ts';

const hoodHeight = (x: number, z: number) => {
  const alongHood = (-0.7 - z) / 1.38;
  const acrossHood = abs(x) / 0.7;
  return (
    0.895 -
    0.05 * alongHood -
    0.03 * alongHood * alongHood -
    0.035 * acrossHood ** 6 +
    0.012 * (acrossHood > 0.52 && acrossHood < 0.6 ? 1 : 0) * 0 +
    0.014 * Math.exp(-(((abs(x) - 0.34) / 0.035) ** 2)) * (1 - 0.3 * alongHood) -
    (alongHood > 0.97 ? (0.03 * (alongHood - 0.97)) / 0.03 : 0)
  );
};

/** капот, крылья и решётка обдува перед стеклом */
export function addHood(mesh: CockpitMesh) {
  setPaint(mesh, bodyRed, 4);
  addSurface(
    mesh,
    (u: number, v: number) => {
      const z = -0.7 - 1.38 * v;
      const x = (u * 2 - 1) * (0.7 - 0.02 * v);
      return [x, hoodHeight(x, z), z];
    },
    28,
    14,
  );
  for (const side of [-1, 1]) {
    addSurface(
      mesh,
      (u: number, v: number) => {
        const z = -0.55 - 1.55 * v;
        const bulgeAngle = u * 1.5;
        return [
          side * (0.712 - 0.02 * v + 0.075 * sin(min(bulgeAngle, 1.57))),
          0.868 - 0.045 * v - 0.016 * v * v + 0.012 * sin(min(bulgeAngle * 2, 3.1)) - 0.12 * (1 - cos(bulgeAngle)),
          z,
        ];
      },
      6,
      10,
    );
  }
  setPaint(mesh, rubberBlack, 5);
  addBeveledBox(mesh, [0, 0.885, -0.69], [0.68, 0.012, 0.035], 0.008);
  setPaint(mesh, [0.03, 0.03, 0.032], 5);
  addSurface(mesh, (u: number, v: number) => [(u * 2 - 1) * 0.5, 0.901 - 0.006 * v, -0.7 - 0.05 * v], 1, 1);
  for (let slotIndex = 0; slotIndex < 14; slotIndex++) {
    addBeveledBox(mesh, [-0.4 + slotIndex * 0.061, 0.9, -0.735], [0.022, 0.003, 0.012], 0.001);
  }
  setPaint(mesh, chrome, 3);
  addBeveledBox(mesh, [0, 0.812, -2.09], [0.68, 0.008, 0.01], 0.004);
}

/** дворники: детали 5 и 6, их поворачивает шейдер */
export function addWipers(mesh: CockpitMesh) {
  for (const wiperIndex of [0, 1]) {
    mesh.partId = 5 + wiperIndex;
    setPaint(mesh, rubberBlack, 5);
    addTube(
      mesh,
      [
        [0, 0, -0.012],
        [0.1, 0.012, -0.022],
        [0.24, 0.012, -0.016],
      ],
      0.0045,
      6,
    );
    addBeveledBox(mesh, [0.265, 0.012, -0.009], [0.18, 0.004, 0.005], 0.002);
    addBeveledBox(mesh, [0.265, 0.012, -0.003], [0.182, 0.0022, 0.004], 0.001);
    addRevolved(
      mesh,
      [
        [0, -0.026],
        [0.012, -0.026],
        [0.014, 0],
      ],
      10,
    );
  }
  mesh.partId = 0;
}

/** боковые зеркала, повёрнутые к глазам водителя */
export function addSideMirrors(mesh: CockpitMesh) {
  for (const side of [-1, 1]) {
    const mirrorPosition = [side * 0.8, 0.99, -0.4];
    const sideSign = side < 0 ? -1 : 1;
    setPaint(mesh, rubberBlack, 5);
    addTube(
      mesh,
      [
        [side * 0.7, 0.925, -0.41],
        [side * 0.76, 0.925, -0.425],
        [side * 0.8, 0.945, -0.43],
      ],
      0.012,
      8,
    );
    mesh.partTransform = makeTransform(mirrorPosition, 0.02, side < 0 ? -0 : 0);
    const mirrorNormal = normalize(addScaled(normalize(subtract(DRIVER_EYE, mirrorPosition)), normalize([sideSign * 0.1, -0.05, 1])));
    const mirrorYaw = Math.atan2(mirrorNormal[0], mirrorNormal[2]);
    const mirrorPitch = -Math.asin(mirrorNormal[1]);
    mesh.partTransform = makeTransform(mirrorPosition, mirrorPitch, mirrorYaw);
    setPaint(mesh, [0.02, 0.02, 0.022], 0);
    addBeveledBox(mesh, [0, 0, -0.022], [0.085, 0.052, 0.022], 0.018);
    setPaint(mesh, [1, 1, 1], 9);
    addSurface(mesh, (u: number, v: number) => [(u * 2 - 1) * 0.074, (v * 2 - 1) * 0.043, 0.0015], 1, 1);
    mesh.partTransform = null;
  }
}
