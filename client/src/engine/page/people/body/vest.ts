import { bodyColorSlot, bodyMaterial } from '../mesh-builder.ts';
import { collarBones } from './torso-shape.ts';
import type { Outfit } from './outfit.ts';
import type { SkinMeshBuilder } from '../mesh-builder.ts';
import type { TorsoSurface } from './torso-surface.ts';

function addVestBand(builder: SkinMeshBuilder, outfit: Outfit, surface: TorsoSurface, bottomY: number, topY: number, colorSlot: number, material: number, offset: number) {
  const { isLowDetail, sides } = outfit;
  const { getRingAngle, getCollarY, getTopPoint } = surface;
  builder.skin(
    (colorSlot == bodyColorSlot.vest && !isLowDetail
      ? [bottomY, 1.04, 1.1, 1.16, 1.22, 1.28, 1.34, 1.39, topY, 1.475, 1.6]
      : colorSlot == bodyColorSlot.vest
        ? [bottomY, 1.2, topY]
        : [bottomY, (bottomY + topY) / 2, topY]
    ).map((y) =>
      Array.from(
        {
          length: sides,
        },
        (unused, j) => {
          const angle = getRingAngle(j);
          return getTopPoint(
            colorSlot == bodyColorSlot.vest ? Math.min(y, getCollarY(angle) - 0.01 - 0.12 * ((1 + Math.cos(angle)) / 2) ** 9) : y,
            angle,
            offset,
          );
        },
      ),
    ),
    colorSlot,
    material,
    collarBones,
  );
}

/** жилет со светоотражающими полосами */
export function addVest(builder: SkinMeshBuilder, outfit: Outfit, surface: TorsoSurface) {
  const { person } = outfit;
  addVestBand(builder, outfit, surface, 0.96, 1.445, bodyColorSlot.vest, bodyMaterial.tee, 0.01);
  if (person.stripe) {
    addVestBand(builder, outfit, surface, 1.1, 1.15, bodyColorSlot.stripe, bodyMaterial.refl, 0.013);
    addVestBand(builder, outfit, surface, 1.24, 1.29, bodyColorSlot.stripe, bodyMaterial.refl, 0.013);
  }
}
