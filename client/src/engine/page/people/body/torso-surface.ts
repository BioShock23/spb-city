import { vectorLength } from '../../../shared/math/vector-length.ts';
import { clampUnit, lerp } from '../../../shared/math/scalar.ts';
import { gaussianBump, smoothStep } from '../mesh-builder.ts';
import { getTorsoSection, getTorsoPoint, torsoSquareness } from './torso-shape.ts';
import type { Outfit } from './outfit.ts';
import type { SkinPoint } from '../mesh-builder.ts';

/** стёжка пуховика */
export const getQuiltOffset = (y: number) => 0.0105 * (Math.abs(Math.sin((y * Math.PI) / 0.085)) ** 0.6 - 0.75);

export type TorsoSurface = ReturnType<typeof createTorsoSurface>;

/** поверхность одежды на туловище: складки, расклешение подола, точки для деталей */
export function createTorsoSurface(outfit: Outfit) {
  const {
    person,
    isLowDetail,
    sides,
    fatScale,
    wear,
    thickness,
    drape,
    wrinkliness,
    seed,
    coatKind,
    hasRibHem,
    ribTopY,
    isTucked,
    hasRoundNeck,
  } = outfit;
  const getRingAngle = (i: number) => (i / sides) * 2 * Math.PI;
  const makeTorsoRing = (y: number | ((angle: number) => number), offset: number, ringDrape = drape) =>
    Array.from(
      {
        length: sides,
      },
      (unused, j) => getTorsoPoint(person, typeof y == 'function' ? y(getRingAngle(j)) : y, getRingAngle(j), offset, ringDrape),
    );
  const neckDip = hasRoundNeck ? (person.isFemale ? 0.05 : 0.044) : 0;
  const getCollarY = (angle: number) =>
    (person.kid ? 1.528 : hasRoundNeck ? (person.isFemale ? 1.508 : 1.519) : 1.512) -
    (person.isFemale ? 0.01 : 0) -
    neckDip * ((1 + Math.cos(angle)) / 2) ** 2.2;
  const getFoldDepth = (y: number, angle: number) => {
    if (!wrinkliness) {
      return 0;
    }
    let fold = 0.0055 * smoothStep(1.25, 0.93, y) * (Math.sin(angle * 4 + seed + y * 5) + 0.7 * Math.sin(angle * 6 - seed - y * 8));
    const absAngle = Math.abs(Math.atan2(Math.sin(angle), Math.cos(angle)));
    const fromSide = (1.25 - (absAngle > 1.57 ? Math.PI - absAngle : absAngle)) * 0.17;
    const belowArmpit = 1.37 - y;
    if (belowArmpit > 0 && belowArmpit < 0.45) {
      const armpitDistance = Math.sqrt(fromSide * fromSide + belowArmpit * belowArmpit);
      fold +=
        0.005 *
        Math.sin(Math.atan2(fromSide, belowArmpit) * 9 + seed) *
        smoothStep(0.03, 0.1, armpitDistance) *
        smoothStep(0.44, 0.16, armpitDistance);
    }
    if (hasRibHem) {
      fold += 0.0055 * gaussianBump(y - ribTopY - 0.045, 0.045) * (1 + 0.8 * Math.sin(angle * 6 + seed + y * 45));
    }
    if (person.sash) {
      fold += 0.006 * gaussianBump(y - 1, 0.05) * Math.sin(angle * 7 + seed);
    }
    return fold * wrinkliness + (hasRibHem ? 0.007 * gaussianBump(y - ribTopY - 0.04, 0.04) : 0);
  };
  const coatFlare = (person.flare ?? 1) * (coatKind ? (coatKind == 2 ? 0.17 : 0.09) : 0.05);
  const getTopPoint = (y: number, angle: number, extraOffset = 0) => {
    const belowWaist = Math.max(0, 0.93 - y);
    const fold = isLowDetail || wear == 'skin' ? 0 : getFoldDepth(y, angle);
    const point = getTorsoPoint(
      person,
      y,
      angle,
      (y > 1.46 ? thickness * lerp(1, 0.6, smoothStep(1.46, 1.5, y)) : thickness) +
        (isTucked || wear == 'skin' ? 0 : (person.kid ? 0.022 : 0.014) * smoothStep(1.02, 0.9, y)) +
        (wear == 'puff' && !isLowDetail ? getQuiltOffset(y) : 0) +
        fold +
        extraOffset,
      drape,
    );
    if (belowWaist > 0) {
      const widening =
        1 +
        ((belowWaist * coatFlare) / 0.17) *
          (1 + (isLowDetail ? 0 : 0.34 * Math.sin(angle * 5 + seed) + 0.22 * Math.sin(angle * 3 - seed * 2)));
      point[0] *= widening;
      point[2] *= widening;
    }
    point[3] = 1 + clampUnit(fold, -0.012, 0) * 26 - 0.3 * gaussianBump(y - 1.33, 0.09) * smoothStep(0.13, 0.18, Math.abs(point[0]));
    return point;
  };
  const fitSkinRing =
    person.pskin && wear == 'skin'
      ? (ring: SkinPoint[]) =>
          ring.map((point: number[]) => {
            const hipBand = smoothStep(0.64, 0.72, point[1]) * smoothStep(1.14, 1, point[1]);
            if (hipBand > 0) {
              const fatScale = 1 + 0.45 * (person.fat || 0);
              const radius = vectorLength(point[0] / (0.176 * fatScale ** 0.7), point[2] / (0.132 * fatScale));
              if (radius > 0.95) {
                const shrink = lerp(1, 0.95 / radius, hipBand);
                point[0] *= shrink;
                point[2] *= shrink;
              }
            }
            return point;
          })
      : (keepRing: SkinPoint[]) => keepRing;
  const getFrontPoint = (x: number, y: number, offset?: number, occlusion = 1) => {
    const halfWidth = getTorsoSection(person, y, drape)[0] + thickness;
    const sinAngle = Math.min(0.999, (Math.abs(x) / halfWidth) ** (1 / torsoSquareness));
    const point = getTopPoint(y, Math.sign(x) * Math.asin(sinAngle), offset);
    point[3] = occlusion;
    return point;
  };
  const getSurfacePoint = (y: number, angle: number, offset: number, occlusion = 1) => {
    const point = getTorsoPoint(person, y, angle, offset, 0);
    point[3] = occlusion;
    return point;
  };
  return { getRingAngle, makeTorsoRing, getCollarY, getTopPoint, getFrontPoint, getSurfacePoint, fitSkinRing };
}
