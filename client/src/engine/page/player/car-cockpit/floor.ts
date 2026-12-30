import { blackPlastic } from './colors.ts';
import { setPaint } from './cockpit-mesh.ts';
import { addBeveledBox, addSurface, addTube } from './shapes.ts';
import type { CockpitMesh } from './cockpit-mesh.ts';

/** пол, коврики и педали */
export function addFloor(mesh: CockpitMesh) {
  setPaint(mesh, [0.02, 0.02, 0.022], 2);
  setPaint(mesh, [0.036, 0.036, 0.04], 2);
  addSurface(mesh, (u: number, v: number) => [(u * 2 - 1) * 0.74, 0.29, -0.82 + v * 2.42], 1, 1);
  addSurface(mesh, (u: number, v: number) => [(u * 2 - 1) * 0.74, 0.28 + v * 0.64, -0.8 + v * 0.08], 1, 1);
  addSurface(mesh, (u: number, v: number) => [(u * 2 - 1) * 0.7, 0.28 + v * 0.17, -0.6 - v * 0.17], 1, 1);
  for (const side of [-1, 1]) {
    for (const [matZ, matHalfLength] of [
      [-0.27, 0.27],
      [0.68, 0.15],
    ]) {
      setPaint(mesh, [0.022, 0.022, 0.024], 0);
      addBeveledBox(mesh, [side * 0.4, 0.296, matZ], [0.235, 0.008, matHalfLength], 0.006);
      setPaint(mesh, [0.05, 0.05, 0.054], 0);
      for (let ribIndex = 0; ribIndex < (matHalfLength > 0.2 ? 9 : 5); ribIndex++) {
        addBeveledBox(mesh, [side * 0.4, 0.305, matZ - matHalfLength + 0.045 + ribIndex * 0.057], [0.2, 0.003, 0.006], 0.002);
      }
    }
  }
  for (const [pedalX, pedalY] of [
    [-0.5, 0.46],
    [-0.38, 0.46],
    [-0.25, 0.45],
  ]) {
    setPaint(mesh, blackPlastic, 0);
    addBeveledBox(mesh, [pedalX, pedalY, -0.55], [pedalX > -0.3 ? 0.02 : 0.032, pedalX > -0.3 ? 0.05 : 0.028, 0.006], 0.004);
    addTube(
      mesh,
      [
        [pedalX, pedalY + 0.02, -0.56],
        [pedalX, pedalY + 0.18, -0.62],
      ],
      0.006,
      5,
    );
  }
}
