import { statuePatina } from '../kit.ts';
import { addRoofFigure } from '../../../../shared/landmarks/statues.ts';
import type { MeshBuilder } from '../../../../shared/geometry/mesh-builder.ts';
import type { Flag } from '../../../../shared/math/scalar.ts';

/** ваза на парапете */
export const addUrn = (builder: MeshBuilder, x: number, y: number, z: number, scale: number, color = statuePatina) =>
  builder.lathe(
    x,
    y,
    z,
    [
      [0.3 * scale, 0],
      [0.13 * scale, 0.3 * scale],
      [0.44 * scale, 0.75 * scale],
      [0.5 * scale, 1.1 * scale],
      [0.3 * scale, 1.3 * scale],
      [0.38 * scale, 1.5 * scale],
      [0.16 * scale, 1.72 * scale],
      [0.01, 2 * scale],
    ],
    15,
    color,
    {
      segments: 7,
    },
  );

/** статуя на парапете */
export const addRoofStatue = (builder: MeshBuilder, x: number, y: number, z: number, statueHeight: number, color = statuePatina, pose: Flag = 0, material = 15) =>
  addRoofFigure(builder, x, y, z, statueHeight, material, color, pose);
