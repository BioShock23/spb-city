import { clampUnit } from '../../../shared/math/scalar.ts';
import { bodyColorSlot, bodyMaterial } from '../mesh-builder.ts';
import type { BodyOptions } from '../body/outfit.ts';
import type { SkinMeshBuilder } from '../mesh-builder.ts';

/** собака на поводке рядом с человеком */
export function addDog(builder: SkinMeshBuilder, person: BodyOptions, isLowDetail: boolean, dogKind: number) {
  const x = -0.62;
  const z = 0.42;
  const coatSlot = bodyColorSlot.hat;
  const sides = isLowDetail ? 5 : 9;
  const bodyBones = [14, 14, 0];
  const headBones = [15, 15, 0];
  const furMaterial = bodyMaterial.fur;
  const isSmall = dogKind == 2;
  const bodyHeight = isSmall ? 0.21 : 0.4;
  const halfLength = 0.27;
  const girth = isSmall ? 0.075 : 0.1;
  const makeRing = (dz: number, y: number, radiusX: number, radiusY: number) =>
    Array.from(
      {
        length: sides,
      },
      (unused, j) => {
        const angle = (j / sides) * 2 * Math.PI;
        return [x + Math.cos(angle) * radiusX, y + Math.sin(angle) * radiusY, z + dz];
      },
    );
  builder.skin(
    [
      makeRing(-halfLength - 0.06, bodyHeight + 0.01, girth * 0.4, girth * 0.45),
      makeRing(-halfLength, bodyHeight, girth * 0.85, girth * 0.9),
      makeRing(-0.05, bodyHeight, girth * 0.95, girth * 0.95),
      makeRing(halfLength * 0.6, bodyHeight - 0.01, girth * 1.05, girth * 1.2),
      makeRing(halfLength, bodyHeight + 0.02, girth * 0.8, girth * 0.95),
      makeRing(halfLength + 0.07, bodyHeight + 0.06, girth * 0.55, girth * 0.65),
    ],
    coatSlot,
    furMaterial,
    bodyBones,
    {
      capStart: 1,
      capEnd: 1,
    },
  );
  builder.skin(
    [
      makeRing(halfLength + 0.02, bodyHeight + 0.09, girth * 0.55, girth * 0.6),
      makeRing(halfLength + 0.08, bodyHeight + 0.17, girth * 0.6, girth * 0.65),
      makeRing(halfLength + 0.15, bodyHeight + 0.19, girth * 0.62, girth * 0.62),
      makeRing(halfLength + 0.2, bodyHeight + 0.17, girth * 0.4, girth * 0.4),
      makeRing(halfLength + 0.29, bodyHeight + 0.15, girth * 0.28, girth * 0.27),
      makeRing(halfLength + 0.31, bodyHeight + 0.15, girth * 0.12, girth * 0.12),
    ],
    coatSlot,
    furMaterial,
    headBones,
    {
      capStart: 1,
      capEnd: 1,
    },
  );
  builder.blob(x, bodyHeight + 0.165, z + halfLength + 0.312, 0.014, 0.012, 0.01, bodyColorSlot.dark, bodyMaterial.gloss, headBones, 5, 3);
  for (const side of [-1, 1]) {
    builder.blob(
      x + side * girth * 0.55,
      bodyHeight + 0.2,
      z + halfLength + 0.12,
      0.012,
      0.05,
      0.028,
      coatSlot,
      furMaterial,
      headBones,
      5,
      3,
      0.8,
    );
    if (!isLowDetail) {
      builder.blob(
        x + side * girth * 0.32,
        bodyHeight + 0.2,
        z + halfLength + 0.2,
        0.008,
        0.008,
        0.006,
        bodyColorSlot.dark,
        bodyMaterial.gloss,
        headBones,
        5,
        3,
      );
    }
    for (const [legZ, legBone] of [
      [halfLength * 0.72, side > 0 ? 16 : 17],
      [-halfLength * 0.85, side > 0 ? 18 : 19],
    ]) {
      builder.tube(
        [
          [x + side * girth * 0.6, bodyHeight - 0.02, z + legZ, 0.036],
          [x + side * girth * 0.6, bodyHeight * 0.5, z + legZ - (legZ < 0 ? 0.02 : 0), 0.022],
          [x + side * girth * 0.6, 0.03, z + legZ, 0.017],
          [x + side * girth * 0.6, 0.012, z + legZ + 0.03, 0.018],
        ],
        coatSlot,
        furMaterial,
        [14, legBone, 1],
        isLowDetail ? 3 : 6,
      );
    }
  }
  builder.tube(
    [
      [x, bodyHeight + 0.05, z - halfLength - 0.04, 0.022],
      [x, bodyHeight + 0.14, z - halfLength - 0.12, 0.026],
      [x, bodyHeight + 0.24, z - halfLength - 0.13, 0.022],
      [x, bodyHeight + 0.29, z - halfLength - 0.09, 0.006],
    ],
    coatSlot,
    furMaterial,
    bodyBones,
    isLowDetail ? 3 : 6,
  );
  builder.tube(
    [
      [x, bodyHeight + 0.12, z + halfLength + 0.02, 0.052],
      [x, bodyHeight + 0.15, z + halfLength + 0.04, 0.052],
    ],
    bodyColorSlot.accessory,
    bodyMaterial.leather,
    headBones,
    8,
  );
  builder.tube(
    [
      [x, bodyHeight + 0.18, z + halfLength + 0, 0.004],
      [x + 0.1, 0.58, z - 0.02, 0.004],
      [-0.206, 0.815, 0.03, 0.004],
    ],
    bodyColorSlot.accessory,
    bodyMaterial.leather,
    (point: number[]) => [14, 21, clampUnit((point[0] - x) / 0.36)],
    3,
  );
}
