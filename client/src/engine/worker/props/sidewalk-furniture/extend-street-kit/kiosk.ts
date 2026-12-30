import { umbrellaPalettes } from './colors.ts';
import { localFrame } from './primitives.ts';
import type { StreetDrawing } from '../extend-street-kit.ts';
import type { Vec3 } from '../../../../shared/math/vec3.ts';

/** киоск с полосатым навесом и афишами по бокам */
export const createKiosk =
  ({ builder, addBox, addCylinder, addPanel, addFineDetail }: StreetDrawing) =>
  (x: number, y: number, z: number, yaw: number, seed: number) => {
    const frame = localFrame(x, y, yaw);
    const wallColor = [
      [52, 92, 84],
      [112, 40, 44],
      [226, 214, 190],
      [44, 62, 92],
    ][(seed * 4) | 0];
    const [awningColorA, awningColorB] = umbrellaPalettes[((seed * 8) | 0) % 4];
    addBox(builder, x, y, z, yaw, 1.15, 0.85, 2.5, wallColor);
    addBox(builder, x, y, z + 2.5, yaw, 1.3, 1, 0.14, [44, 48, 50]);
    addCylinder(x, y, z + 2.64, 0.9, 0.3, 0.32, 8, [60, 66, 66]);
    addPanel(...frame(0, -0.85), yaw, 0.86, z + 1.05, z + 2.05, 0.02, [255, 206, 132], 34);
    for (const side of [-0.3, 0.3]) {
      addBox(builder, ...frame(side, -0.88), z + 1.05, yaw, 0.018, 0.02, 1, [40, 44, 46]);
    }
    addBox(builder, ...frame(0, -1.02), z + 0.98, yaw, 0.95, 0.2, 0.05, [210, 204, 192]);
    for (let i = 0; i < 8; i++) {
      const along = -1.12 + i * 0.28;
      const stripeColor = i & 1 ? awningColorA : awningColorB;
      const awningVertex = (along: number, across: number, vertexZ: number) => {
        const spot = frame(along, across);
        return builder.addVertex(spot[0], vertexZ, -spot[1], 9, 0, 0.9, 0.3, ...(stripeColor as Vec3));
      };
      builder.quad(
        awningVertex(along, -1.62, z + 2.08),
        awningVertex(along + 0.28, -1.62, z + 2.08),
        awningVertex(along + 0.28, -0.85, z + 2.42),
        awningVertex(along, -0.85, z + 2.42),
      );
      builder.quad(
        awningVertex(along, -1.62, z + 1.93),
        awningVertex(along + 0.28, -1.62, z + 1.93),
        awningVertex(along + 0.28, -1.62, z + 2.08),
        awningVertex(along, -1.62, z + 2.08),
      );
    }
    for (const side of [1, -1]) {
      addPanel(
        ...frame(side * 1.15, 0),
        yaw + (side * Math.PI) / 2,
        0.55,
        z + 0.6,
        z + 2.1,
        0.03,
        [(seed * 255) | 0, ((seed * 907) % 255) | 0, ((seed * 3301) % 255) | 0],
        33,
      );
    }
    addFineDetail(() => {
      for (let i = 0; i < 4; i++) {
        addCylinder(
          ...frame(-0.6 + i * 0.18, -1.04),
          z + 1.03,
          0.05,
          0.04,
          0.13,
          6,
          [
            [240, 236, 226],
            [150, 96, 54],
          ][i & 1],
        );
      }
    });
    addCylinder(...frame(0.98, -1.25), z, 0.17, 0.2, 0.62, 7, [70, 74, 74], 9, 0);
  };
