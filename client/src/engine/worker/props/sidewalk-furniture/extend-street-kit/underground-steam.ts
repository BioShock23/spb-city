import type { StreetDrawing } from '../extend-street-kit.ts';
import type { Vec3 } from '../../../../shared/math/vec3.ts';
/** вентиляционный павильон метро */
export const createVentPavilion =
  ({ addCylinder, addPanel, addFineDetail }: StreetDrawing) =>
  (x: number, y: number, z: number, yaw: number, seed: number) => {
    const wallColor = seed < 0.5 ? [196, 176, 136] : [176, 170, 158];
    const darkColor = [58, 60, 58];
    addCylinder(x, y, z, 1.55, 1.5, 0.5, 8, [128, 120, 114]);
    addCylinder(x, y, z + 0.5, 1.36, 1.36, 1.9, 8, wallColor, 9, 0);
    for (let i = 0; i < 8; i++) {
      const angle = ((i + 0.5) / 8) * 2 * Math.PI;
      const louverX = x + Math.cos(angle) * 1.26;
      const louverY = y + Math.sin(angle) * 1.26;
      addPanel(louverX, louverY, angle + Math.PI / 2, 0.36, z + 0.8, z + 2.15, 0.03, darkColor);
      addFineDetail(() => {
        for (let k = 0; k < 5; k++) {
          addPanel(louverX, louverY, angle + Math.PI / 2, 0.36, z + 0.86 + k * 0.26, z + 0.97 + k * 0.26, 0.07, [112, 114, 108]);
        }
      });
    }
    addCylinder(x, y, z + 2.4, 1.6, 1.66, 0.18, 8, wallColor);
    addCylinder(x, y, z + 2.58, 1.5, 0.9, 0.45, 8, [74, 96, 86], 9, 0);
    addCylinder(x, y, z + 3.03, 0.9, 0.14, 0.35, 8, [74, 96, 86]);
    addCylinder(x, y, z + 3.38, 0.06, 0.02, 0.5, 5, darkColor);
  };

/** пар над люком */
export const createSteam =
  ({ steamBuilder }: StreetDrawing) =>
  (x: number, y: number, z: number, seed: number) => {
    const steamVertex = (offsetX: number, offsetY: number, offsetZ: number, normal: number[], u: number, v: number) =>
      steamBuilder.addVertex(x + offsetX, z + offsetZ, -(y + offsetY), 35, ...(normal as Vec3), (seed * 255) | 0, 0, 0, u, v);
    steamBuilder.quad(
      steamVertex(-0.55, -0.55, 0.03, [0, 1, 0], -1, -1),
      steamVertex(0.55, -0.55, 0.03, [0, 1, 0], 1, -1),
      steamVertex(0.55, 0.55, 0.03, [0, 1, 0], 1, 1),
      steamVertex(-0.55, 0.55, 0.03, [0, 1, 0], -1, 1),
    );
    for (const [axisX, axisY] of [
      [1, 0],
      [0, 1],
    ]) {
      steamBuilder.quad(
        steamVertex(-1.3 * axisX, -1.3 * axisY, 0.03, [axisY, 0, axisX], -1, 0),
        steamVertex(1.3 * axisX, 1.3 * axisY, 0.03, [axisY, 0, axisX], 1, 0),
        steamVertex(1.3 * axisX, 1.3 * axisY, 3.6, [axisY, 0, axisX], 1, 1),
        steamVertex(-1.3 * axisX, -1.3 * axisY, 3.6, [axisY, 0, axisX], -1, 1),
      );
    }
  };
