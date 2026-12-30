import { PI, cos, sin } from '../car-interior.ts';
import { blackPlastic, chrome, darkGray } from './colors.ts';
import { setPaint } from './cockpit-mesh.ts';
import { addDecal, addTexturedDisc } from './flat-shapes.ts';
import { addBeveledBox, addRevolved, addSurface, addTube } from './shapes.ts';
import { makeTransform } from './vectors.ts';
import type { CockpitMesh } from './cockpit-mesh.ts';

/** решётки обдува салона */
export function addAirVents(mesh: CockpitMesh) {
  mesh.partTransform = makeTransform([0.09, 0.862, -0.394], -0.1);
  setPaint(mesh, [1, 1, 1], 6);
  addDecal(mesh, [-0.075, 0, 0.003], 0.066, 0.021, 'airVent');
  addDecal(mesh, [0.075, 0, 0.003], 0.066, 0.021, 'airVent');
  setPaint(mesh, darkGray, 0);
  addBeveledBox(mesh, [0, 0, -0.004], [0.152, 0.028, 0.006], 0.004);
  mesh.partTransform = makeTransform([0.62, 0.862, -0.394], -0.1);
  setPaint(mesh, [1, 1, 1], 6);
  addDecal(mesh, [-0.03, 0, 0.003], 0.05, 0.021, 'airVent');
  mesh.partTransform = null;
}

/** печка, магнитола, часы и кнопки */
export function addRadioPanel(mesh: CockpitMesh) {
  mesh.partTransform = makeTransform([0.09, 0.74, -0.415], -0.12);
  setPaint(mesh, [0.034, 0.034, 0.037], 0);
  addBeveledBox(mesh, [0, -0.02, -0.02], [0.178, 0.115, 0.03], 0.01);
  setPaint(mesh, [1, 1, 1], 6);
  addDecal(mesh, [-0.02, 0.052, 0.0115], 0.128, 0.03, 'heaterPanel');
  addDecal(mesh, [-0.02, -0.022, 0.0115], 0.128, 0.036, 'radio');
  setPaint(mesh, [0.04, 0.04, 0.043], 0);
  addBeveledBox(mesh, [0.142, 0.05, 0.012], [0.026, 0.026, 0.004], 0.003);
  setPaint(mesh, [1, 1, 1], 6);
  addTexturedDisc(mesh, [0.142, 0.05, 0.0165], 0.022, 'clock');
  addDecal(mesh, [0, -0.083, 0.0115], 0.088, 0.02, 'switches');
  setPaint(mesh, chrome, 3);
  for (const knobX of [-0.1255, 0.0855]) {
    addRevolved(
      mesh,
      [
        [0, 0.034],
        [0.012, 0.033],
        [0.0135, 0.012],
      ],
      16,
      [knobX, -0.022, 0],
    );
  }
  addBeveledBox(mesh, [0, -0.112, 0.011], [0.09, 0.003, 0.003], 0.001);
  mesh.partTransform = null;
}

/** бардачок */
export function addGlovebox(mesh: CockpitMesh) {
  mesh.partTransform = makeTransform([0.45, 0.735, -0.431], -0.09);
  setPaint(mesh, darkGray, 0);
  addBeveledBox(mesh, [0, 0, 0.004], [0.165, 0.066, 0.008], 0.006);
  setPaint(mesh, chrome, 3);
  addRevolved(
    mesh,
    [
      [0, 0.022],
      [0.011, 0.021],
      [0.013, 0.012],
    ],
    14,
    [0, 0.042, 0],
  );
  setPaint(mesh, [1, 1, 1], 6);
  addDecal(mesh, [0.09, -0.036, 0.0125], 0.05, 0.0125, 'badge');
  mesh.partTransform = null;
}

/** тоннель в полу и гармошка рычага передач */
export function addTunnel(mesh: CockpitMesh) {
  setPaint(mesh, [0.03, 0.03, 0.033], 0);
  addSurface(
    mesh,
    (u: number, v: number) => {
      const angle = (u * 2 - 1) * 1.5;
      return [sin(angle) * 0.13, 0.36 + 0.13 * cos(angle), -0.62 + v * 1.35];
    },
    8,
    3,
  );
  addBeveledBox(mesh, [0.09, 0.6, -0.47], [0.15, 0.075, 0.06], 0.02);
  setPaint(mesh, [0.018, 0.018, 0.02], 1);
  const bootCenter = [0, 0.485, -0.12];
  for (let foldIndex = 0; foldIndex < 5; foldIndex++) {
    const foldRadius = 0.075 - foldIndex * 0.012;
    const foldY = bootCenter[1] + foldIndex * 0.014;
    mesh.partTransform = makeTransform([bootCenter[0], foldY, bootCenter[2]], -PI / 2);
    addRevolved(
      mesh,
      [
        [foldRadius, 0],
        [foldRadius * 0.93, 0.012],
        [foldRadius - 0.013, 0.014],
      ],
      16,
    );
    mesh.partTransform = null;
  }
}

/** рычаг передач: деталь 4 */
export function addGearLever(mesh: CockpitMesh) {
  mesh.partId = 4;
  setPaint(mesh, chrome, 3);
  addTube(
    mesh,
    [
      [0, 0, 0],
      [0, 0.13, 0],
      [0, 0.2, 0.012],
    ],
    0.0065,
    8,
  );
  setPaint(mesh, [0.022, 0.022, 0.024], 0);
  mesh.partTransform = makeTransform([0, 0.222, 0.014], -PI / 2 + 0.1);
  addRevolved(
    mesh,
    [
      [0.012, -0.03],
      [0.024, -0.012],
      [0.027, 0.006],
      [0.02, 0.02],
    ],
    18,
  );
  setPaint(mesh, [1, 1, 1], 6);
  addTexturedDisc(mesh, [0, 0, 0.0205], 0.0205, 'gearKnob');
  mesh.partTransform = null;
  mesh.partId = 0;
}

/** ручник */
export function addHandbrake(mesh: CockpitMesh) {
  setPaint(mesh, blackPlastic, 0);
  addTube(
    mesh,
    [
      [0, 0.5, 0.36],
      [0, 0.58, 0.2],
      [0, 0.605, 0.12],
    ],
    0.013,
    8,
  );
  setPaint(mesh, chrome, 3);
  addTube(
    mesh,
    [
      [0, 0.605, 0.12],
      [0, 0.612, 0.1],
    ],
    0.007,
    8,
  );
}
