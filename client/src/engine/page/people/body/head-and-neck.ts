import { bodyColorSlot, bodyMaterial, smoothStep } from '../mesh-builder.ts';
import { getHeadAngle, getHeadSurfacePoint, headBone, headOcclusion, headRingHeights, headRingHeightsCoarse } from '../head.ts';
import { getTorsoPoint } from './torso-shape.ts';
import type { Outfit } from './outfit.ts';
import type { SkinMeshBuilder } from '../mesh-builder.ts';

function addHead(builder: SkinMeshBuilder, outfit: Outfit) {
  const { person, isLowDetail, face } = outfit;
  const headSides = isLowDetail ? 9 : 24;
  const headRings = (isLowDetail ? headRingHeightsCoarse : headRingHeights).map((y) =>
    Array.from(
      {
        length: headSides,
      },
      (unused, j) => getHeadSurfacePoint(y, getHeadAngle(j, headSides), face),
    ),
  );
  builder.skin(
    headRings,
    bodyColorSlot.skin,
    face.age == 1 ? bodyMaterial.faceO : person.kid ? bodyMaterial.faceK : bodyMaterial.face,
    headBone,
    {
      capStart: 1,
      capEnd: 1,
      ao: headOcclusion,
    },
  );
}

function addNeck(builder: SkinMeshBuilder, outfit: Outfit) {
  const { person, isLowDetail, wear } = outfit;
  const isOpenNeck = wear == 'tee' || wear == 'shirt' || wear == 'knit' || wear == 'skin' || wear == 'plaid';
  const neckSides = isLowDetail ? 6 : 16;
  builder.skin(
    (isLowDetail
      ? [1.44, 1.52, 1.61]
      : isOpenNeck
        ? [1.405, 1.435, 1.455, 1.468, 1.482, 1.5, 1.525, 1.56, 1.615]
        : [1.47, 1.5, 1.54, 1.575, 1.615]
    ).map((y) =>
      Array.from(
        {
          length: neckSides,
        },
        (unused, j) => getTorsoPoint(person, y, (j / neckSides) * 2 * Math.PI, -0.0015, 0),
      ),
    ),
    bodyColorSlot.skin,
    bodyMaterial.skin,
    (point: number[]) => [1, 2, smoothStep(1.47, 1.58, point[1])],
    {
      ao: (point: number[]) => 1 - 0.45 * smoothStep(1.5, 1.57, point[1]) * smoothStep(-0.06, 0.05, point[2]),
    },
  );
}

function addEars(builder: SkinMeshBuilder, outfit: Outfit) {
  const { face } = outfit;
  for (const side of [-1, 1]) {
    const earX = side * 0.0755 * face.w;
    builder.blob(earX, 1.688, -0.012, 0.0085, 0.0315, 0.0165, bodyColorSlot.skin, bodyMaterial.skin, headBone, 7, 5, 0.9);
    builder.blob(earX + side * 0.0062, 1.694, -0.008, 0.0045, 0.019, 0.0092, bodyColorSlot.skin, bodyMaterial.skin, headBone, 5, 2, 0.42);
  }
}

/** голова, шея и уши */
export function addHeadAndNeck(builder: SkinMeshBuilder, outfit: Outfit) {
  addHead(builder, outfit);
  addNeck(builder, outfit);
  if (!outfit.isLowDetail) {
    addEars(builder, outfit);
  }
}
