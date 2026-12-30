import { localFrame } from './primitives.ts';
import type { StreetDrawing } from '../extend-street-kit.ts';
import type { Vec2 } from '../../../../shared/math/vec3.ts';

/** огороженная яма дорожных работ с конусами */
export const createRoadworks =
  ({ builder, addBox, addCylinder, addPanel }: StreetDrawing) =>
  (x: number, y: number, z: number, yaw: number, seed: number) => {
    const frame = localFrame(x, y, yaw);
    const red = [204, 46, 36];
    const white = [236, 234, 228];
    const addBarrier = (along: number, across: number, turn: number, halfWidth: number) => {
      const center = frame(along, across);
      const angle = yaw + turn;
      for (const railZ of [0.45, 0.85]) {
        for (let k = 0; k < 6; k++) {
          const offset = ((k - 2.5) * halfWidth) / 3;
          const spot: Vec2 = [center[0] + Math.cos(angle) * offset, center[1] + Math.sin(angle) * offset];
          addPanel(...spot, angle, halfWidth / 6, z + railZ, z + railZ + 0.2, 0.02, k & 1 ? red : white, 9, 1);
        }
      }
      for (const end of [-1, 1]) {
        const legSpot: Vec2 = [center[0] + Math.cos(angle) * halfWidth * end * 0.9, center[1] + Math.sin(angle) * halfWidth * end * 0.9];
        addBox(builder, ...legSpot, z, angle, 0.025, 0.025, 1.1, white);
        addBox(builder, ...legSpot, z, angle, 0.05, 0.25, 0.05, [50, 52, 54]);
      }
    };
    addBarrier(0, -0.95, 0, 1.25);
    addBarrier(0, 0.95, Math.PI, 1.25);
    addBarrier(1.4, 0, Math.PI / 2, 0.8);
    addBarrier(-1.4, 0, -Math.PI / 2, 0.8);
    addCylinder(...frame(0.55, 0.15), z, 0.75, 0.05, 0.5, 9, [150, 122, 84], 9, 0);
    addBox(builder, ...frame(-0.55, 0), z, yaw, 0.62, 0.5, 0.012, [24, 22, 20]);
    for (const [coneAlong, coneAcross] of [
      [-1.8, -1.1],
      [1.85, -1.05],
    ]) {
      const coneSpot = frame(coneAlong, coneAcross);
      addBox(builder, ...coneSpot, z, yaw, 0.19, 0.19, 0.04, [34, 34, 36]);
      addCylinder(...coneSpot, z + 0.04, 0.14, 0.09, 0.22, 8, [226, 92, 28], 9, 0);
      addCylinder(...coneSpot, z + 0.26, 0.09, 0.065, 0.13, 8, white, 9, 0);
      addCylinder(...coneSpot, z + 0.39, 0.065, 0.03, 0.2, 8, [226, 92, 28]);
    }
    addCylinder(...frame(-1.35, -0.95), z + 1.12, 0.07, 0.06, 0.14, 6, [255, 120, 30], 34);
  };
