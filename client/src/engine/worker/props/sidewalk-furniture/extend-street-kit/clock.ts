import { ironColor } from './colors.ts';
import type { StreetDrawing } from '../extend-street-kit.ts';
import type { Vec3 } from '../../../../shared/math/vec3.ts';

/** уличные часы на столбе с двумя циферблатами */
export const createStreetClock =
  ({ builder, addBox, addCylinder, addDisc, addFineDetail, addBar }: StreetDrawing) =>
  (x: number, y: number, z: number, yaw: number, seed: number) => {
    addCylinder(x, y, z, 0.2, 0.14, 0.5, 8, ironColor, 9, 0);
    addCylinder(x, y, z + 0.5, 0.075, 0.055, 2.7, 8, ironColor, 9, 0);
    addCylinder(x, y, z + 3.15, 0.12, 0.12, 0.08, 8, ironColor);
    addCylinder(x, y, z + 4.15, 0.12, 0.02, 0.3, 8, ironColor);
    for (const face of [0, Math.PI]) {
      addDisc(x, y, z + 3.7, yaw + face, 0.5, 0.1, ironColor, 18);
      const cosYaw = Math.cos(yaw + face);
      const sinYaw = Math.sin(yaw + face);
      const faceX = x + sinYaw * 0.115;
      const faceY = y - cosYaw * 0.115;
      const dialPoint = (radius: number, angle: number, depth: number): Vec3 => [
        faceX + cosYaw * Math.sin(angle) * radius + sinYaw * depth,
        faceY + sinYaw * Math.sin(angle) * radius - cosYaw * depth,
        z + 3.7 + Math.cos(angle) * radius,
      ];
      const dialRim = [];
      for (let k = 0; k < 18; k++) {
        const angle = (k / 18) * 2 * Math.PI;
        dialRim.push(
          builder.addVertex(
            ...((point: Vec3): Vec3 => [point[0], point[2], -point[1]])(dialPoint(0.44, angle, 0)),
            34,
            sinYaw,
            0,
            cosYaw,
            236,
            226,
            196,
          ),
        );
      }
      for (let k = 1; k < 17; k++) {
        builder.indices.push(dialRim[0], dialRim[k], dialRim[k + 1]);
      }
      addFineDetail(() => {
        for (let k = 0; k < 12; k++) {
          addBar(
            dialPoint(k % 3 ? 0.38 : 0.34, (k / 12) * 2 * Math.PI, 0.012),
            dialPoint(0.41, (k / 12) * 2 * Math.PI, 0.012),
            0.011,
            [30, 30, 32],
          );
        }
      });
      addBar(dialPoint(-0.05, -1.05, 0.02), dialPoint(0.24, -1.05, 0.02), 0.018, [24, 24, 26]);
      addBar(dialPoint(-0.07, 1.1, 0.03), dialPoint(0.37, 1.1, 0.03), 0.013, [24, 24, 26]);
    }
    addBox(builder, x, y, z + 3.22, yaw, 0.1, 0.09, 0.96, ironColor);
  };
