import { flowerColors } from './colors.ts';
import { localFrame } from './primitives.ts';
import type { StreetDrawing } from '../extend-street-kit.ts';
import type { Vec3 } from '../../../../shared/math/vec3.ts';

/** большой цветочный ковёр с узором */
export const createFlowerCarpet =
  ({ builder, addBox }: StreetDrawing) =>
  (x: number, y: number, z: number, yaw: number, carpetLength: number, carpetWidth: number) => {
    const frame = localFrame(x, y, yaw);
    const columns = Math.round(carpetLength / 0.9);
    const rows = Math.round(carpetWidth / 0.85);
    addBox(builder, x, y, z, yaw, carpetLength / 2 + 0.25, carpetWidth / 2 + 0.25, 0.16, [150, 146, 140]);
    for (let i = 0; i < columns; i++) {
      for (let j = 0; j < rows; j++) {
        const alongT = (i + 0.5) / columns;
        const sideT = ((j + 0.5) / rows - 0.5) * 2;
        const band = alongT * 3.4 - sideT * sideT * 0.55;
        const color =
          alongT < 0.24 && Math.abs(sideT) > 0.55
            ? [84, 30, 56]
            : alongT < 0.3 && Math.abs(sideT) > 0.3
              ? flowerColors[3]
              : [flowerColors[2], [176, 30, 40], flowerColors[2], flowerColors[3], [176, 30, 40], flowerColors[2]][
                  Math.max(0, (band * 1.9) | 0) % 6
                ];
        const petalVertex = (offsetAlong: number, offsetAcross: number, lift: number, unused: number, shade: number) => {
          const spot = frame((alongT - 0.5) * carpetLength + offsetAlong, (sideT * carpetWidth) / 2 + offsetAcross);
          return builder.addVertex(spot[0], z + lift, -spot[1], 29, 0, 1, 0, ...(color.map((channel) => channel * shade) as Vec3));
        };
        const halfCellLength = carpetLength / columns / 2;
        const halfCellWidth = carpetWidth / rows / 2;
        builder.quad(
          petalVertex(-halfCellLength, -halfCellWidth, 0.17, 0, 0.5),
          petalVertex(halfCellLength, -halfCellWidth, 0.17, 0, 0.5),
          petalVertex(halfCellLength, halfCellWidth, 0.17, 0, 0.5),
          petalVertex(-halfCellLength, halfCellWidth, 0.17, 0, 0.5),
        );
        for (let k = 0; k < 5; k++) {
          const jitter = ((i * 31 + j * 17 + k * 13) % 23) / 23;
          const flowerAlong = ((k % 3) - 1) * halfCellLength * 0.62 + (jitter - 0.5) * 0.12;
          const flowerAcross = (k > 2 ? 0.45 : k == 1 ? -0.1 : -0.5) * halfCellWidth + (((jitter * 7) % 1) - 0.5) * 0.14;
          const petalRadius = 0.2 + 0.05 * jitter;
          const center = petalVertex(flowerAlong, flowerAcross, 0.4 + 0.1 * jitter, 0, 1.08);
          const petals = [0, 1, 2, 3].map((k) =>
            petalVertex(
              flowerAlong + Math.cos(k * 1.571 + jitter * 6) * petalRadius,
              flowerAcross + Math.sin(k * 1.571 + jitter * 6) * petalRadius,
              0.18,
              0,
              0.72,
            ),
          );
          for (let k = 0; k < 4; k++) {
            builder.indices.push(petals[k], petals[(k + 1) % 4], center);
          }
        }
      }
    }
  };
