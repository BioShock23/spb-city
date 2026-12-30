import { bodyColorSlot, bodyMaterial } from '../mesh-builder.ts';
import { rightHandBones } from './shared.ts';
import type { BodyOptions } from '../body/outfit.ts';
import type { SkinMeshBuilder } from '../mesh-builder.ts';

/** телефон в руке */
export function addPhone(builder: SkinMeshBuilder, person: BodyOptions, isLowDetail: boolean) {
  const diagonal = Math.SQRT1_2;
  const makePhoneRing = (x: number, halfLength: number, halfWidth: number, pointCount: number) => {
    const ring = [];
    for (let i = 0; i < pointCount; i++) {
      const angle = ((i + 0.5) / pointCount) * 2 * Math.PI;
      const cosAngle = Math.cos(angle);
      const sinAngle = Math.sin(angle);
      const along = Math.sign(cosAngle) * Math.abs(cosAngle) ** 0.22 * halfLength;
      const across = Math.sign(sinAngle) * Math.abs(sinAngle) ** 0.22 * halfWidth;
      ring.push([x, 0.812 + (across - along) * diagonal, 0.024 + (along + across) * diagonal]);
    }
    return ring;
  };
  const pointCount = isLowDetail ? 4 : 16;
  const phoneX = -0.2015;
  builder.skin(
    isLowDetail
      ? [makePhoneRing(phoneX - 0.005, 0.092, 0.046, 4), makePhoneRing(phoneX + 0.005, 0.092, 0.046, 4)]
      : [
          makePhoneRing(phoneX - 0.0045, 0.074, 0.0345, pointCount),
          makePhoneRing(phoneX - 0.0035, 0.0765, 0.037, pointCount),
          makePhoneRing(phoneX + 0.0035, 0.0765, 0.037, pointCount),
          makePhoneRing(phoneX + 0.0045, 0.075, 0.0355, pointCount),
        ],
    bodyColorSlot.dark,
    bodyMaterial.plain,
    rightHandBones,
    {
      capStart: 1,
      capEnd: 1,
    },
  );
  builder.skin(
    [makePhoneRing(phoneX + 0.0046, 0.0725, 0.033, pointCount), makePhoneRing(phoneX + 0.0052, 0.072, 0.0325, pointCount)],
    bodyColorSlot.light,
    bodyMaterial.screen,
    rightHandBones,
    {
      capEnd: 1,
    },
  );
}

/** раскрытый зонт */
export function addUmbrella(builder: SkinMeshBuilder, person: BodyOptions, isLowDetail: boolean) {
  const sides = isLowDetail ? 8 : 16;
  const getUmbrellaPoint = (radius: number, z: number, angle: number) => [-0.206 + Math.cos(angle) * radius, 0.815 + Math.sin(angle) * radius, 0.02 + z];
  builder.tube(
    [
      [-0.206, 0.815 + 0.028, -0.105, 0.01],
      [-0.206, 0.815 + 0.01, -0.122, 0.011],
      [-0.206, 0.815, -0.1, 0.0115],
      [-0.206, 0.815, 0.075, 0.0115],
      [-0.206, 0.815, 0.09, 0.006],
      [-0.206, 0.815, 1.05, 0.005],
    ],
    bodyColorSlot.dark,
    bodyMaterial.gloss,
    rightHandBones,
    isLowDetail ? 4 : 6,
  );
  const makeCanopyRing = (radius: number, z: number) =>
    Array.from(
      {
        length: sides,
      },
      (unused, j) =>
        getUmbrellaPoint(radius * (isLowDetail || j % 2 ? 1 : 0.975), z - (j % 2 && !isLowDetail ? 0 : 0.012), (j / sides) * 2 * Math.PI),
    );
  builder.skin(
    [
      makeCanopyRing(0.55, 0.8),
      makeCanopyRing(0.5, 0.885),
      makeCanopyRing(0.36, 0.965),
      makeCanopyRing(0.18, 1.005),
      makeCanopyRing(0.02, 1.02),
    ],
    bodyColorSlot.hat,
    bodyMaterial.umbrella,
    rightHandBones,
  );
}

/** трость */
export function addStick(builder: SkinMeshBuilder, person: BodyOptions, isLowDetail: boolean) {
  builder.tube(
    [
      [-0.206, 0.808, -0.052, 0.01],
      [-0.206, 0.816, -0.03, 0.0115],
      [-0.206, 0.816, 0.05, 0.0115],
      [-0.206, 0.8, 0.074, 0.011],
      [-0.206, 0.77, 0.082, 0.0095],
      [-0.206, 0.02, 0.085, 0.009],
    ],
    bodyColorSlot.accessory,
    bodyMaterial.leather,
    rightHandBones,
    isLowDetail ? 3 : 6,
  );
}

/** удочка с катушкой */
export function addFishingRod(builder: SkinMeshBuilder, person: BodyOptions, isLowDetail: boolean) {
  builder.tube(
    [
      [-0.206, 0.815, -0.25, 0.012],
      [-0.206, 0.815, 0.25, 0.011],
      [-0.206, 0.885, 1.6, 0.006],
      [-0.206, 0.965, 3.2, 0.0025],
    ],
    bodyColorSlot.dark,
    bodyMaterial.gloss,
    rightHandBones,
    4,
  );
  builder.wheel(-0.206, 0.775, 0.12, 0.03, 0.03, bodyColorSlot.light, bodyMaterial.gloss, rightHandBones, 8);
}
