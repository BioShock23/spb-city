import { PI, STEERING_WHEEL_MOUNT, cos, min, sin } from '../car-interior.ts';
import { blackPlastic, chrome } from './colors.ts';
import { setPaint } from './cockpit-mesh.ts';
import { addBeveledBox, addRevolved, addSurface, addTube } from './shapes.ts';
import { makeTransform } from './vectors.ts';
import type { CockpitMesh } from './cockpit-mesh.ts';

function addSpoke(mesh: CockpitMesh, spokeAngle: number) {
  const sinSpoke = sin(spokeAngle);
  const cosSpoke = cos(spokeAngle);
  setPaint(mesh, [0.022, 0.022, 0.024], 0);
  const spokeHalfWidth = spokeAngle == PI ? 0.021 : 0.024;
  addSurface(
    mesh,
    (u: number, v: number) => {
      const radial = 0.03 + v * 0.155;
      const lateral = (u * 2 - 1) * spokeHalfWidth * (1 - 0.25 * v);
      return [
        sinSpoke * radial + cosSpoke * lateral,
        cosSpoke * radial - sinSpoke * lateral,
        -0.034 * (1 - v) ** 1.6 + 0.007 * cos((u * 2 - 1) * 1.5),
      ];
    },
    5,
    8,
  );
  setPaint(mesh, chrome, 3);
  for (const stripOffset of [-0.008, 0.008]) {
    addTube(
      mesh,
      [
        [sinSpoke * 0.07 + cosSpoke * stripOffset, cosSpoke * 0.07 - sinSpoke * stripOffset, -0.008],
        [sinSpoke * 0.16 + cosSpoke * stripOffset, cosSpoke * 0.16 - sinSpoke * stripOffset, 0.004],
      ],
      0.0018,
      5,
    );
  }
}

/** руль: деталь 1, его поворачивает шейдер */
export function addSteeringWheel(mesh: CockpitMesh) {
  mesh.partId = 1;
  setPaint(mesh, [0.018, 0.018, 0.02], 0);
  const rimPath = [];
  for (let k = 0; k < 48; k++) {
    const angle = (k / 48) * 2 * PI;
    rimPath.push([sin(angle) * 0.19, cos(angle) * 0.19, 0]);
  }
  addTube(mesh, rimPath, 0.0118, 10, 1);
  for (const side of [-1, 1]) {
    const gripPath = [];
    for (let k = 0; k <= 8; k++) {
      const angle = side * (1.25 + k * 0.07);
      gripPath.push([sin(angle) * 0.19, cos(angle) * 0.19, 0]);
    }
    addTube(mesh, gripPath, (t: number) => 0.0106 + 0.0038 * min(1, 9 * t * (1 - t)), 10);
  }
  for (const spokeAngle of [PI / 2, -PI / 2, PI]) {
    addSpoke(mesh, spokeAngle);
  }
  setPaint(mesh, [0.026, 0.026, 0.029], 0);
  addBeveledBox(mesh, [0, -0.004, -0.012], [0.062, 0.046, 0.02], 0.017);
  setPaint(mesh, chrome, 3);
  addBeveledBox(mesh, [0, -0.004, 0.0075], [0.034, 0.0025, 0.0015], 0.001);
  setPaint(mesh, [0.03, 0.03, 0.033], 0);
  addRevolved(
    mesh,
    [
      [0.034, -0.1],
      [0.034, -0.03],
    ],
    16,
  );
  mesh.partId = 0;
}

/** рулевая колонка с подрулевыми рычагами и замок зажигания */
export function addSteeringColumn(mesh: CockpitMesh) {
  mesh.partTransform = makeTransform([STEERING_WHEEL_MOUNT[0], STEERING_WHEEL_MOUNT[1], STEERING_WHEEL_MOUNT[2]], -STEERING_WHEEL_MOUNT[3]);
  setPaint(mesh, blackPlastic, 0);
  addBeveledBox(mesh, [0, -0.012, -0.14], [0.052, 0.045, 0.085], 0.022);
  for (const side of [-1, 1]) {
    addTube(
      mesh,
      [
        [side * 0.045, 0.004, -0.085],
        [side * 0.13, 0.022, -0.07],
        [side * 0.172, 0.03, -0.058],
      ],
      (t: number) => 0.005 + 0.0025 * t,
      7,
    );
  }
  mesh.partTransform = null;
  setPaint(mesh, chrome, 3);
  mesh.partTransform = makeTransform([-0.27, 0.775, -0.245], -0.3);
  addRevolved(
    mesh,
    [
      [0, 0.012],
      [0.012, 0.01],
      [0.013, -0.01],
    ],
    14,
  );
  mesh.partTransform = null;
}
