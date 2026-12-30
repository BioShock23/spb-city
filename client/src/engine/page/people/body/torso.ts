import { lerp } from '../../../shared/math/scalar.ts';
import { bodyColorSlot, bodyMaterial, smoothStep } from '../mesh-builder.ts';
import { getTorsoBones } from './torso-shape.ts';
import type { Outfit } from './outfit.ts';
import type { SkinMeshBuilder } from '../mesh-builder.ts';
import type { TorsoSurface } from './torso-surface.ts';

/** верх одежды от подола до ворота */
function addTop(builder: SkinMeshBuilder, outfit: Outfit, surface: TorsoSurface) {
  const { isLowDetail, sides, wear, topMaterial, topSlot, ribTopY, isTucked } = outfit;
  const { getRingAngle, getCollarY, getTopPoint, fitSkinRing } = surface;
  const heights: number[] = [];
  const bottomY = wear == 'skin' ? 1 : isTucked ? 0.93 : ribTopY;
  if (isLowDetail) {
    heights.push(...(bottomY < 0.5 ? [bottomY, 0.65, 0.88] : bottomY < 0.7 ? [bottomY, 0.88] : [bottomY]), 1.05, 1.2, 1.32, 1.42);
  } else if (wear == 'puff') {
    for (let y = bottomY; y < 1.44; y += 0.0425) {
      heights.push(y);
    }
  } else {
    let y = bottomY;
    for (; y < 0.88; y += 0.075) {
      heights.push(y);
    }
    const stepCount = Math.round((1.425 - y) / 0.05);
    for (let i = 0; i <= stepCount; i++) {
      heights.push(lerp(y, 1.425, i / stepCount));
    }
  }
  const rings = heights.map((y) =>
    fitSkinRing(
      Array.from(
        {
          length: sides,
        },
        (unused, j) => getTopPoint(y, getRingAngle(j)),
      ),
    ),
  );
  for (const t of isLowDetail ? [0.6, 1] : [0.35, 0.7, 1]) {
    rings.push(
      Array.from(
        {
          length: sides,
        },
        (unused, j) => getTopPoint(lerp(heights[heights.length - 1], getCollarY(getRingAngle(j)), t), getRingAngle(j)),
      ),
    );
  }
  if (!isLowDetail && !isTucked && wear != 'skin') {
    rings.unshift(rings[0].map((point: number[]) => [point[0] * 0.9, point[1] + 0.03, point[2] * 0.9, 0.45]));
  }
  builder.skin(rings, topSlot, topMaterial, getTorsoBones);
}

/** резинка по низу */
function addRibHem(builder: SkinMeshBuilder, outfit: Outfit, surface: TorsoSurface) {
  const { isLowDetail, thickness, topSlot, ribTopY, hemY } = outfit;
  const { makeTorsoRing } = surface;
  builder.skin(
    (isLowDetail ? [hemY, ribTopY + 0.01] : [hemY, hemY + 0.003, hemY + 0.025, ribTopY + 0.006, ribTopY + 0.012]).map((y, i) =>
      makeTorsoRing(y, [thickness * 0.2, thickness * 0.75, thickness * 0.9, thickness * 0.95, thickness * 0.5][isLowDetail ? 1 : i]),
    ),
    topSlot,
    bodyMaterial.rib,
    getTorsoBones,
    {
      ao: 0.9,
    },
  );
}

function addHips(builder: SkinMeshBuilder, outfit: Outfit, surface: TorsoSurface) {
  const { person, isLowDetail, wear, drape, isTucked } = outfit;
  const { makeTorsoRing, fitSkinRing } = surface;
  builder.skin(
    (isLowDetail
      ? wear == 'skin'
        ? [0.8, 0.93, 1.04]
        : [0.84, 0.95]
      : isTucked || wear == 'skin'
        ? [0.79, 0.83, 0.87, 0.91, 0.95, 0.99, 1.035]
        : [0.79, 0.83, 0.87, 0.91, 0.95]
    ).map((y) =>
      fitSkinRing(
        makeTorsoRing(
          y,
          y < 0.8 ? -0.004 : wear == 'skin' ? 0.013 * smoothStep(1.05, 1, y) : isTucked ? 0.006 : -0.003,
          wear == 'skin' ? drape : 0,
        ),
      ),
    ),
    person.pskin ? bodyColorSlot.skin : bodyColorSlot.pants,
    person.pskin ? bodyMaterial.skin : (person.pantsMaterial ?? bodyMaterial.denim),
    [0, 0, 0],
    {
      ao: (point: number[]) => 1 - 0.45 * smoothStep(0.09, 0, Math.abs(point[0])) * smoothStep(0.86, 0.79, point[1]),
    },
  );
}

/** туловище: верх, резинка по низу и таз */
export function addTorso(builder: SkinMeshBuilder, outfit: Outfit, surface: TorsoSurface) {
  addTop(builder, outfit, surface);
  if (outfit.hasRibHem) {
    addRibHem(builder, outfit, surface);
  }
  if (!outfit.skirt) {
    addHips(builder, outfit, surface);
  }
}
