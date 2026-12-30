import { bodyColorSlot, bodyMaterial, makeSuperellipseRing } from '../mesh-builder.ts';
import { rollingBones } from './shared.ts';
import type { BodyOptions } from '../body/outfit.ts';
import type { SkinMeshBuilder } from '../mesh-builder.ts';

/** сумка на колёсах */
export function addCart(builder: SkinMeshBuilder, person: BodyOptions, isLowDetail: boolean) {
  builder.skin(
    [
      [0.16, 0.15, 0.1],
      [0.18, 0.17, 0.12],
      [0.55, 0.18, 0.125],
      [0.62, 0.16, 0.11],
      [0.645, 0.1, 0.06],
    ].map(([y, radiusX, radiusZ]) => makeSuperellipseRing(y, 0.22, -0.47 + (y - 0.16) * 0.12, radiusX, radiusZ, isLowDetail ? 6 : 12, 3.4)),
    bodyColorSlot.accessory,
    bodyMaterial.plaid,
    rollingBones,
    {
      capStart: 1,
      capEnd: 1,
    },
  );
  for (const side of [-1, 1]) {
    builder.wheel(
      0.22 + side * 0.19,
      0.085,
      -0.47 - 0.06,
      0.085,
      0.028,
      bodyColorSlot.dark,
      bodyMaterial.rubber,
      rollingBones,
      isLowDetail ? 6 : 12,
    );
    if (!isLowDetail) {
      builder.tube(
        [
          [0.22 + side * 0.13, 0.12, -0.47 - 0.13, 0.009],
          [0.22 + side * 0.12, 0.74, -0.47 - 0.05, 0.009],
          [0.22 + side * 0.06, 0.885, -0.47 + 0.31, 0.009],
        ],
        bodyColorSlot.light,
        bodyMaterial.gloss,
        rollingBones,
        4,
      );
    }
  }
  builder.tube(
    [
      [0.22 - 0.08, 0.885, -0.47 + 0.32, 0.011],
      [0.22 + 0.08, 0.885, -0.47 + 0.32, 0.011],
    ],
    bodyColorSlot.dark,
    bodyMaterial.rubber,
    rollingBones,
    4,
  );
}

/** коляска */
export function addPram(builder: SkinMeshBuilder, person: BodyOptions, isLowDetail: boolean) {
  const sides = isLowDetail ? 6 : 12;
  builder.skin(
    [
      [0.44, 0.12, 0.27],
      [0.47, 0.17, 0.34],
      [0.62, 0.2, 0.38],
      [0.7, 0.205, 0.39],
    ].map(([y, radiusX, radiusZ]) => makeSuperellipseRing(y, 0, 0.93, radiusX, radiusZ, sides, 3)),
    bodyColorSlot.accessory,
    bodyMaterial.tee,
    rollingBones,
    {
      capStart: 1,
    },
  );
  builder.skin(
    [
      [0.7, 0.2, 0.36, 0],
      [0.71, 0.19, 0.35, 0],
      [0.735, 0.12, 0.26, 0],
    ].map(([y, radiusX, radiusZ]) => makeSuperellipseRing(y, 0, 0.93, radiusX, radiusZ, sides, 3)),
    bodyColorSlot.light,
    bodyMaterial.knit,
    rollingBones,
    {
      capEnd: 1,
    },
  );
  {
    const hoodRings = [];
    for (let i = 0; i <= (isLowDetail ? 2 : 5); i++) {
      const tilt = (i / (isLowDetail ? 2 : 5)) * 1.5;
      const ring = [];
      for (let j = 0; j < (isLowDetail ? 5 : 9); j++) {
        const angle = (j / ((isLowDetail ? 5 : 9) - 1) - 0.5) * Math.PI;
        ring.push([
          Math.sin(angle) * 0.207,
          0.7 + Math.cos(angle) * 0.27 * Math.cos(tilt * 0.5 + 0.1) + 0,
          0.93 + 0.1 + tilt * 0.2 * Math.cos(angle) + 0.02,
        ]);
      }
      for (let j = ring.length - 2; j > 0; j--) {
        ring.push([ring[j][0] * 0.93, ring[j][1] - 0.012, ring[j][2]]);
      }
      hoodRings.push(ring);
    }
    builder.skin(hoodRings, bodyColorSlot.accessory, bodyMaterial.tee, rollingBones, {
      capEnd: 1,
    });
  }
  for (const side of [-1, 1]) {
    for (const z of [-0.27, 0.27]) {
      builder.wheel(
        side * 0.21,
        0.115,
        0.93 + z,
        0.115,
        0.035,
        bodyColorSlot.dark,
        bodyMaterial.rubber,
        rollingBones,
        isLowDetail ? 6 : 12,
      );
    }
    if (!isLowDetail) {
      builder.tube(
        [
          [side * 0.19, 0.14, 0.93 + 0.27, 0.01],
          [side * 0.17, 0.46, 0.93 - 0.1, 0.01],
          [side * 0.17, 1, 0.93 - 0.55, 0.011],
        ],
        bodyColorSlot.light,
        bodyMaterial.gloss,
        rollingBones,
        4,
      );
      builder.tube(
        [
          [side * 0.19, 0.14, 0.93 - 0.27, 0.01],
          [side * 0.17, 0.46, 0.93 + 0.1, 0.01],
        ],
        bodyColorSlot.light,
        bodyMaterial.gloss,
        rollingBones,
        4,
      );
    }
  }
  builder.tube(
    [
      [-0.17, 1, 0.93 - 0.55, 0.014],
      [0.17, 1, 0.93 - 0.55, 0.014],
    ],
    bodyColorSlot.dark,
    bodyMaterial.rubber,
    rollingBones,
    5,
  );
}
