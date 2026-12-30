import { localFrame } from './primitives.ts';
import type { StreetDrawing } from '../extend-street-kit.ts';
import type { Vec3 } from '../../../../shared/math/vec3.ts';

/** стойка с велосипедами */
export const createBikeRack =
  ({ builder, addBox, addFineDetail, addBar, addRing }: StreetDrawing) =>
  (x: number, y: number, z: number, yaw: number, seed: number) => {
    const bikeCount = 3 + ((seed * 3) | 0);
    const frame = localFrame(x, y, yaw);
    const bikeColors = [
      [190, 40, 44],
      [36, 92, 150],
      [230, 226, 218],
      [40, 44, 46],
      [60, 140, 110],
      [226, 140, 40],
    ];
    for (let i = 0; i < bikeCount; i++) {
      const along = (i - (bikeCount - 1) / 2) * 0.8;
      const roll = (seed * (i + 2) * 11) % 1;
      {
        const rackNear = frame(along, -0.32);
        const rackFar = frame(along, 0.32);
        addBar([...rackNear, z], [...rackNear, z + 0.8], 0.024, [150, 156, 158]);
        addBar([...rackFar, z], [...rackFar, z + 0.8], 0.024, [150, 156, 158]);
        addBar([...rackNear, z + 0.8], [...rackFar, z + 0.8], 0.024, [150, 156, 158]);
      }
      if (roll < 0.22) {
        continue;
      }
      const bikeYaw = yaw + Math.PI / 2 + 0.18 * (roll - 0.5);
      const wheelRadius = 0.34;
      const bikeFrame = localFrame(...frame(along + 0.13, 0), bikeYaw);
      const bikeColor = bikeColors[((roll * 47) % 6) | 0];
      const rearHub: Vec3 = [...bikeFrame(-0.52, 0), z + wheelRadius];
      const frontHub: Vec3 = [...bikeFrame(0.52, 0), z + wheelRadius];
      const crank: Vec3 = [...bikeFrame(-0.06, 0), z + 0.3];
      const seatPost: Vec3 = [...bikeFrame(-0.2, 0), z + 0.86];
      const handlebar: Vec3 = [...bikeFrame(0.36, 0), z + 0.92];
      for (const hub of [rearHub, frontHub]) {
        addRing(...hub, bikeYaw, wheelRadius, 0.045, [24, 24, 26], 29);
        addFineDetail(() => addRing(...hub, bikeYaw, 0.05, 0.05, [170, 172, 174], 29, 6));
      }
      addBar(rearHub, crank, 0.016, bikeColor, 29);
      addBar(crank, seatPost, 0.02, bikeColor, 29);
      addBar(rearHub, [...bikeFrame(-0.17, 0), z + 0.76], 0.013, bikeColor, 29);
      addBar([...bikeFrame(-0.17, 0), z + 0.76], [...bikeFrame(0.38, 0), z + 0.78], 0.02, bikeColor, 29);
      addBar(crank, [...bikeFrame(0.4, 0), z + 0.68], 0.021, bikeColor, 29);
      addBar(frontHub, handlebar, 0.018, bikeColor, 29);
      addBox(builder, ...bikeFrame(-0.21, 0), z + 0.86, bikeYaw, 0.13, 0.06, 0.05, [30, 30, 32], 29);
      addBar([...bikeFrame(0.34, -0.26), z + 0.98], [...bikeFrame(0.34, 0.26), z + 0.98], 0.014, [30, 30, 32], 29);
      if (roll > 0.7) {
        addBox(builder, ...bikeFrame(0.62, 0), z + 0.72, bikeYaw, 0.14, 0.17, 0.2, [142, 108, 70], 29);
      }
    }
  };
