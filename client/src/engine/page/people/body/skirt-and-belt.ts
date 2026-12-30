import { lerp } from '../../../shared/math/scalar.ts';
import { bodyColorSlot, bodyMaterial, gaussianBump, smoothStep } from '../mesh-builder.ts';
import { collarBones, getTorsoBones, getTorsoPoint } from './torso-shape.ts';
import type { Outfit } from './outfit.ts';
import type { SkinMeshBuilder } from '../mesh-builder.ts';
import type { TorsoSurface } from './torso-surface.ts';

/** юбка со складками */
export function addSkirt(builder: SkinMeshBuilder, outfit: Outfit, surface: TorsoSurface) {
  const { person, isLowDetail, sides, seed, coatKind, hemY, skirt, isTucked } = outfit;
  const { getRingAngle } = surface;
  const skirtBottomY = skirt == 2 ? 0.33 : 0.5;
  const skirtMaterial = person.skirtMaterial ?? bodyMaterial.silk;
  const flareScale = (person.skirtFlare ?? 0.13) / 0.17;
  const foldCount = isTucked ? 6 : 5;
  builder.skin(
    (coatKind && hemY - skirtBottomY > 0.02
      ? [skirtBottomY, hemY + 0.04]
      : isLowDetail
        ? [skirtBottomY, 0.7, 0.9, 1.03]
        : [
            skirtBottomY,
            skirtBottomY + 0.004,
            lerp(skirtBottomY, 0.86, 0.25),
            lerp(skirtBottomY, 0.86, 0.5),
            lerp(skirtBottomY, 0.86, 0.75),
            0.86,
            0.91,
            0.96,
            1.005,
            1.045,
          ]
    ).map((y, row) => {
      const drop = Math.max(0, 0.9 - y);
      return Array.from(
        {
          length: sides,
        },
        (unused, j) => {
          const angle = getRingAngle(j);
          const point = getTorsoPoint(person, y, angle, 0.008 + (isTucked ? 0.006 * gaussianBump(y - 0.99, 0.03) : 0), 0);
          const fold = isLowDetail
            ? 0
            : (0.15 * Math.sin(angle * foldCount + seed + y * 1.5) + 0.08 * Math.sin(angle * 3 - seed)) * smoothStep(0, 0.4, drop);
          const widening = 1 + drop * flareScale * 0.85 * (1 + fold * 1.6) + fold * 0.22;
          point[0] *= widening;
          point[2] *= widening;
          point[3] = 1 + Math.min(0, fold) * 1.6 - (row == 0 && !isLowDetail ? 0.4 : 0);
          return point;
        },
      );
    }),
    person.skirtc ? bodyColorSlot.belt : bodyColorSlot.top,
    skirtMaterial,
    (point: number[]) =>
      point[1] > 0.97
        ? getTorsoBones(point)
        : [
            0,
            point[0] > 0 ? 7 : 9,
            (skirt == 2 ? 0.9 : 0.72) * smoothStep(0.95, 0.62, point[1]) * smoothStep(0, 0.055, Math.abs(point[0])),
          ],
  );
}

/** пояс юбки поверх заправленного верха */
export function addWaistband(builder: SkinMeshBuilder, outfit: Outfit, surface: TorsoSurface) {
  const { person } = outfit;
  const { makeTorsoRing } = surface;
  builder.skin(
    [
      [1.022, 0.002],
      [1.026, 0.01],
      [1.052, 0.01],
      [1.056, 0.002],
    ].map(([y, offset]) => makeTorsoRing(y, offset + 0.006, 0.1)),
    person.skirtc ? bodyColorSlot.belt : bodyColorSlot.top,
    bodyMaterial.plain,
    collarBones,
    {
      ao: 0.8,
    },
  );
}

/** ремень брюк */
export function addBelt(builder: SkinMeshBuilder, outfit: Outfit, surface: TorsoSurface) {
  const { thickness } = outfit;
  const { makeTorsoRing } = surface;
  builder.skin(
    [1, 1.045].map((y) => makeTorsoRing(y, thickness + 0.009)),
    bodyColorSlot.belt,
    bodyMaterial.leather,
    collarBones,
  );
}
