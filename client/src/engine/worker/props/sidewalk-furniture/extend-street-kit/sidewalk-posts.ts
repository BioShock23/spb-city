import { ironColor } from './colors.ts';
import { localFrame } from './primitives.ts';
import type { StreetDrawing } from '../extend-street-kit.ts';
import type { Vec3 } from '../../../../shared/math/vec3.ts';

/** тумбы с провисающими цепями */
export const createChainPosts =
  ({ addCylinder, addFineDetail, addBar }: StreetDrawing) =>
  (x: number, y: number, z: number, yaw: number, seed: number, postCount = 5) => {
    const frame = localFrame(x, y, yaw);
    const spacing = 1.75;
    for (let i = 0; i < postCount; i++) {
      const postSpot = frame((i - (postCount - 1) / 2) * spacing, 0);
      addCylinder(...postSpot, z, 0.13, 0.11, 0.12, 7, ironColor, 9, 0);
      addCylinder(...postSpot, z + 0.12, 0.075, 0.055, 0.66, 7, ironColor, 9, 0);
      addCylinder(...postSpot, z + 0.78, 0.1, 0.04, 0.16, 7, ironColor);
      addFineDetail(() => {
        addCylinder(...postSpot, z + 0.75, 0.1, 0.1, 0.05, 7, ironColor);
      });
      if (i) {
        addFineDetail(() => {
          const prevAlong = (i - 1 - (postCount - 1) / 2) * spacing;
          let previousPoint = null;
          for (let k = 0; k <= 5; k++) {
            const t = k / 5;
            const point = [...frame(prevAlong + t * spacing, 0), z + 0.72 - 0.26 * (1 - (2 * t - 1) ** 2)];
            if (previousPoint) {
              addBar(previousPoint, point, 0.017, [56, 60, 60]);
            }
            previousPoint = point;
          }
        });
      }
    }
  };

/** складной рекламный щит */
export const createSandwichBoard =
  ({ builder }: StreetDrawing) =>
  (x: number, y: number, z: number, yaw: number, seed: number) => {
    const frame = localFrame(x, y, yaw);
    const posterColor = [(seed * 255) | 0, ((seed * 907) % 255) | 0, ((seed * 3301) % 255) | 0];
    for (const face of [0, Math.PI]) {
      const cosYaw = Math.cos(yaw + face);
      const sinYaw = Math.sin(yaw + face);
      const boardVertex = (across: number, up: number, depth: number, material: number, color: number[]) =>
        builder.addVertex(
          x + cosYaw * across + sinYaw * depth,
          z + up,
          -(y + sinYaw * across - cosYaw * depth),
          material,
          sinYaw * 0.95,
          0.25,
          cosYaw * 0.95,
          ...(color as Vec3),
          (across + 0.3) / 0.6,
          up / 1.05,
        );
      builder.quad(
        boardVertex(-0.33, 0, 0.3, 9, ironColor),
        boardVertex(0.33, 0, 0.3, 9, ironColor),
        boardVertex(0.33, 1.12, 0.02, 9, ironColor),
        boardVertex(-0.33, 1.12, 0.02, 9, ironColor),
      );
      builder.quad(
        boardVertex(-0.29, 0.08, 0.3, 33, posterColor),
        boardVertex(0.29, 0.08, 0.3, 33, posterColor),
        boardVertex(0.29, 1.06, 0.055, 33, posterColor),
        boardVertex(-0.29, 1.06, 0.055, 33, posterColor),
      );
    }
  };

/** синий почтовый ящик */
export const createMailbox =
  ({ builder, addBox, addCylinder, addPanel }: StreetDrawing) =>
  (x: number, y: number, z: number, yaw: number, seed: number) => {
    addBox(builder, x, y, z, yaw, 0.04, 0.04, 0.7, [60, 64, 68]);
    addBox(builder, x, y, z + 0.7, yaw, 0.25, 0.19, 0.62, [34, 78, 160]);
    addCylinder(x, y, z + 1.32, 0.24, 0.1, 0.1, 8, [34, 78, 160]);
    addPanel(x, y, yaw, 0.16, z + 1.08, z + 1.14, 0.2, [20, 24, 30]);
    addPanel(x, y, yaw, 0.18, z + 0.8, z + 0.98, 0.2, [236, 238, 240]);
  };
