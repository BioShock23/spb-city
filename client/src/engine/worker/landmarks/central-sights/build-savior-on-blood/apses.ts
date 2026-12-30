import { addWindow } from '../../facade-kit/kit.ts';
import { ornamentWhite } from '../kit.ts';
import { addKokoshnik, domeGold, placeAt, redBrick, roofTeal } from './brick-decor.ts';
import type { MeshBuilder } from '../../../../shared/geometry/mesh-builder.ts';

/** три алтарных выступа с золотыми главками */
export const addApses = (builder: MeshBuilder) => {
  placeAt(builder, 0, 0);
  for (const [z, apseRadius, apseHeight] of [
    [0, 6, 20],
    [8.8, 4, 16],
    [-8.8, 4, 16],
  ]) {
    builder
      .lathe(
        23,
        0,
        z,
        [
          [apseRadius, 0],
          [apseRadius, apseHeight],
        ],
        27,
        redBrick,
        {
          segments: 20,
          startAngle: -Math.PI / 2,
          arc: Math.PI,
        },
      )
      .lathe(
        23,
        apseHeight,
        z,
        [
          [apseRadius + 0.5, 0],
          [apseRadius + 0.5, 0.7],
          [apseRadius * 0.6, 2],
        ],
        3,
        roofTeal,
        {
          segments: 20,
        },
      )
      .lathe(
        24,
        apseHeight + 1.6,
        z,
        [
          [apseRadius * 0.42, 0],
          [apseRadius * 0.42, 3.4],
          [apseRadius * 0.55, 3.8],
        ],
        15,
        ornamentWhite,
        {
          segments: 14,
        },
      )
      .onion(24, apseHeight + 5.2, z, apseRadius * 0.6, apseRadius * 1.4, 11, domeGold);
    for (const y of [2.2, 8.6, apseHeight - 2]) {
      builder.lathe(
        23,
        y,
        z,
        [
          [apseRadius + 0.05, 0],
          [apseRadius + 0.35, 0],
          [apseRadius + 0.35, 0.5],
          [apseRadius + 0.05, 0.55],
        ],
        15,
        ornamentWhite,
        {
          segments: 16,
          startAngle: -Math.PI / 2,
          arc: Math.PI,
        },
      );
    }
    for (const angle of [-50, 0, 50]) {
      placeAt(builder, 23, z, 90 + angle);
      addWindow(builder, 0, 10, 1.2, 3.6, apseRadius - 0.02, {
        r: 0.6,
        frameColor: ornamentWhite,
        uv: [2, 4],
      });
      addKokoshnik(builder, 0, apseHeight - 1.3, 2.6, 1.6, apseRadius, 0.25, {
        hasMosaic: 1,
        segments: 8,
        innerColor: null,
      });
    }
    placeAt(builder, 0, 0);
  }
};
