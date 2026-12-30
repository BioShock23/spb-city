import { lerp } from '../../../shared/math/scalar.ts';
import { bodyColorSlot, bodyMaterial, smoothStep } from '../mesh-builder.ts';
import { collarBones, getTorsoBones } from './torso-shape.ts';
import type { Outfit } from './outfit.ts';
import type { SkinMeshBuilder } from '../mesh-builder.ts';
import type { TorsoSurface } from './torso-surface.ts';

/** лацканы пиджака и пальто */
export function addLapels(builder: SkinMeshBuilder, outfit: Outfit, surface: TorsoSurface) {
  const { wear, topSlot } = outfit;
  const { getFrontPoint } = surface;
  const isSuit = wear == 'suit';
  const lapelBottomY = isSuit ? 1.13 : 1.24;
  const getLapelEdge = (y: number) => Math.min((y - lapelBottomY) * (isSuit ? 0.25 : 0.28), 0.052 - 0.25 * Math.max(0, y - 1.42));
  const lapelScale = isSuit ? 1 : 1.35;
  for (const side of [-1, 1]) {
    builder.skin(
      Array.from(
        {
          length: 8,
        },
        (unused, row) => {
          const y = lerp(lapelBottomY - 0.012, 1.482, row / 7);
          const x = Math.max(0, getLapelEdge(y));
          const lapelWidth =
            lapelScale *
            (y < 1.41 ? lerp(0.006, 0.05, smoothStep(lapelBottomY - 0.01, 1.4, y)) : lerp(0.034, 0.04, smoothStep(1.41, 1.48, y)));
          return [
            getFrontPoint(side * (x - 0.001), y, 0.001, 0.8),
            getFrontPoint(side * (x + lapelWidth * 0.45), y, 0.0085),
            getFrontPoint(side * (x + lapelWidth), y, 0.0065),
            getFrontPoint(side * (x + lapelWidth + 0.002), y - 0.002, -0.001, 0.35),
          ];
        },
      ),
      topSlot,
      bodyMaterial.plain,
      collarBones,
      {
        open: 1,
      },
    );
  }
}

/** пояс пальто с пряжкой */
export function addSash(builder: SkinMeshBuilder, outfit: Outfit, surface: TorsoSurface) {
  const { sides, topSlot } = outfit;
  const { getRingAngle, getTopPoint, getFrontPoint } = surface;
  builder.skin(
    [
      [1.028, 0.004],
      [1.032, 0.011],
      [1.068, 0.011],
      [1.072, 0.004],
    ].map(([y, offset]) =>
      Array.from(
        {
          length: sides,
        },
        (unused, j) => getTopPoint(y, getRingAngle(j), offset),
      ),
    ),
    topSlot,
    bodyMaterial.plain,
    collarBones,
    {
      ao: 0.92,
    },
  );
  builder.box(0, 1.028, getFrontPoint(0, 1.05, 0.014)[2], 0.05, 0.044, 0.008, bodyColorSlot.dark, bodyMaterial.gloss, collarBones);
}

/** клапаны карманов */
export function addPocketFlaps(builder: SkinMeshBuilder, outfit: Outfit, surface: TorsoSurface) {
  const { topSlot, coatKind } = outfit;
  const { getFrontPoint } = surface;
  const pocketY = coatKind ? 0.9 : 0.915;
  const flapHeight = coatKind ? 0.05 : 0.034;
  for (const side of [-1, 1]) {
    builder.skin(
      [
        [pocketY + 0.004, 0.001, 0.5],
        [pocketY, 0.008, 1],
        [pocketY - flapHeight, 0.009, 1],
        [pocketY - flapHeight - 0.003, 0, 0.35],
      ].map(([y, offset, occlusion], row) =>
        [-1, 0, 1].map((k) => getFrontPoint(side * (0.098 + k * 0.036), y + k * 0.004, offset, occlusion)),
      ),
      topSlot,
      bodyMaterial.plain,
      getTorsoBones,
      {
        open: 1,
      },
    );
  }
}
