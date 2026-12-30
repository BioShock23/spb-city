import { ornamentWhite } from '../kit.ts';
import { addKokoshnikRing, mosaicBlue, redBrick, windowNavy } from './brick-decor.ts';
import type { MeshBuilder } from '../../../../shared/geometry/mesh-builder.ts';

/** четыре пёстрых купола вокруг шатра */
export const addCornerDomes = (builder: MeshBuilder) => {
  for (const [x, z, domeColor, isOpaque] of [
    [-7, 8.8, [44, 110, 180], 1],
    [13, 8.8, [60, 150, 90], 0],
    [-7, -8.8, [214, 160, 50], 1],
    [13, -8.8, [70, 120, 190], 0],
  ] satisfies [x: number, z: number, domeColor: number[], isOpaque: number][]) {
    builder.box(x, 24, z, 8.4, 2.4, 8.4, 27, redBrick);
    addKokoshnikRing(builder, x, z, 4, 25.8, 6.4, 3.6, 4, {
      fillColor: mosaicBlue,
    });
    builder
      .lathe(
        x,
        26,
        z,
        [
          [3.5, 0],
          [3.5, 9.8],
          [4.2, 10.2],
          [4.2, 11],
        ],
        15,
        ornamentWhite,
        {
          segments: 16,
        },
      )
      .lathe(
        x,
        33.6,
        z,
        [
          [3.56, 0],
          [3.56, 1.5],
        ],
        15,
        mosaicBlue,
        {
          segments: 16,
        },
      )
      .lathe(
        x,
        28.4,
        z,
        [
          [3.55, 0],
          [3.55, 1],
        ],
        27,
        redBrick,
        {
          segments: 16,
        },
      );
    for (let i = 0; i < 8; i++) {
      const angle = i * 0.7854;
      builder.lathe(
        x,
        29.9,
        z,
        [
          [3.58, 0],
          [3.58, 3],
        ],
        18,
        windowNavy,
        {
          segments: 1,
          startAngle: angle - 0.13,
          arc: 0.26,
        },
      );
      builder.lathe(
        x + Math.cos(angle + 0.39) * 3.6,
        29.4,
        z + Math.sin(angle + 0.39) * 3.6,
        [
          [0.36, 0],
          [0.24, 0.4],
          [0.24, 3.8],
          [0.4, 4.2],
        ],
        15,
        ornamentWhite,
        {
          segments: 6,
        },
      );
    }
    addKokoshnikRing(builder, x, z, 3.7, 35, 2.5, 1.5, 8, {
      segments: 6,
      fillColor: [206, 168, 82],
      innerColor: null,
    });
    builder.onion(x, 36.8, z, 5, 12.2, 21, domeColor, {
      uv: 'turn',
      uRepeats: 10,
      vRepeats: 4,
      alpha: isOpaque ? 255 : 120,
      segments: 32,
    });
  }
};
