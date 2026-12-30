import { addWindow } from '../../facade-kit/kit.ts';
import { addWallSlab } from '../../../../shared/geometry/relief-primitives.ts';
import { addWingedOrnament, baseYaw, roofColor, white, yellow } from './kit.ts';
import type { MeshBuilder } from '../../../../shared/geometry/mesh-builder.ts';
import type { QuadCorners } from '../../../tiles/tile-geometry.ts';

/** стены и двускатная крыша со ступенью */
export const addNaveBody = (builder: MeshBuilder) => {
  builder
    .box(2, 0, 0, 58, 15, 29, 15, yellow)
    .box(2, 15, 0, 59.5, 1, 30.5, 15, white)
    .box(4, 16, 0, 50, 3, 17, 15, yellow)
    .addPediment(4, 19, 0, 18, 3.4, 50, 15, yellow, Math.PI / 2)
    .box(31, 0, 0, 3, 17, 20, 15, yellow)
    .addPediment(31, 17, 0, 20, 5, 3, 15, white, Math.PI / 2);
  const roofVertex = (vx: number, vy: number, vz: number, roofSide: number) => builder.addVertex(vx, vy, vz, 0, 0.95, roofSide * 0.3, 3, roofColor, vz, vx);
  for (const side of [1, -1]) {
    const lowerSlope: QuadCorners = [
      roofVertex(-22, 16, side * 15.2, side),
      roofVertex(31, 16, side * 15.2, side),
      roofVertex(31, 19.4, side * 8.4, side),
      roofVertex(-22, 19.4, side * 8.4, side),
    ];
    const upperSlope: QuadCorners = [
      roofVertex(-21, 18.9, side * 9.4, side),
      roofVertex(29.2, 18.9, side * 9.4, side),
      roofVertex(29.2, 22.7, 0, side),
      roofVertex(-21, 22.7, 0, side),
    ];
    for (const quad of [lowerSlope, upperSlope]) {
      if (side > 0) {
        builder.addQuad(...quad);
      } else {
        builder.addQuad(quad[1], quad[0], quad[3], quad[2]);
      }
    }
  }
};

/** окна и пилястры вдоль боковых стен */
export const addNaveWindows = (builder: MeshBuilder, naveOrigin: number[]) => {
  for (const turn of [0, 180]) {
    builder.at(naveOrigin[0], -naveOrigin[1], baseYaw + turn);
    for (let i = 0; i < 8; i++) {
      const x = (i - 3.5) * 6.8;
      addWindow(builder, x, 3.2, 2.5, 8.6, 14.5, {
        r: 1.25,
        frameColor: white,
        uv: [4, 9],
        frameWidth: 0.35,
        segments: 10,
        sill: 1,
      });
      addWingedOrnament(builder, x, 12.05, 14.75, 0.9, white);
      addWallSlab(builder, x, 12.6, 2, 0.9, 14.5, 14.7, white);
      if (i) {
        addWallSlab(builder, x - 3.4, 0.8, 1.1, 14.2, 14.5, 14.9, white);
      }
    }
    addWallSlab(builder, 0, 0, 58, 0.9, 14.4, 14.9, [176, 166, 150], 2);
  }
};
