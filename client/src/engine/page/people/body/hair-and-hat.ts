import { bodyColorSlot, bodyMaterial } from '../mesh-builder.ts';
import { addBeard, addFallingHair, addHair, addHairShell, addMustache, hashNoise, longHairBone, shortHairlineHeight } from '../head.ts';
import { addHat } from '../hats.ts';
import type { Outfit } from './outfit.ts';
import type { SkinMeshBuilder } from '../mesh-builder.ts';

/** волосы, которые видно из-под головного убора */
function addHairUnderHat(builder: SkinMeshBuilder, outfit: Outfit) {
  const { person, isLowDetail, isFemale, face } = outfit;
  const style = person.style || (person.long ? 'long' : isFemale ? 'bob' : 'short');
  const seed = face.sd * 40;
  if (style == 'long' || style == 'bob') {
    addFallingHair(builder, person, isLowDetail, face, {
      sides: isLowDetail ? 10 : 26,
      clumpNoise: (angle: number, t: number) => Math.abs(Math.sin(angle * 4.5 + seed + t * 2)),
      shadeAt: isLowDetail ? 0 : (degrees: number, t: number, angle: number) => 0.72 + 0.28 * Math.abs(Math.sin(angle * 4.5 + seed + t * 2)),
      randomAt: (salt: number) => hashNoise(seed + salt),
      top: 1.79,
      thickness: 0.013,
    });
  } else {
    addHairShell(builder, face, bodyColorSlot.hair, bodyMaterial.hair, {
      sides: isLowDetail ? 8 : 22,
      r: 3,
      top: 1.77,
      hairlineAt: (degrees: number, angle: number) => shortHairlineHeight(degrees) + (isLowDetail ? 0 : 0.004 * Math.sin(angle * 17 + seed)),
      thicknessAt: (degrees, t: number) => (t > 0.99 ? 0.001 : 0.0075),
    });
    if (style == 'tail' && !isLowDetail) {
      builder.tube(
        [
          [0, 1.7, -0.098, 0.018],
          [0, 1.68, -0.135, 0.024],
          [0, 1.58, -0.15, 0.024],
          [0, 1.47, -0.158, 0.008],
        ],
        bodyColorSlot.hair,
        bodyMaterial.hair,
        longHairBone,
        6,
      );
    }
  }
}

/** причёска или головной убор, борода и усы */
export function addHairAndHat(builder: SkinMeshBuilder, outfit: Outfit) {
  const { person, isLowDetail, isFemale, face } = outfit;
  if (!person.hat || person.hat == 'none') {
    addHair(builder, person, isLowDetail, face);
  } else {
    if (person.hat != 'hood' && person.hat != 'platok' && !person.bald && (person.hat != 'ushanka' || isFemale)) {
      addHairUnderHat(builder, outfit);
    }
    if (person.hat != 'hidden') {
      addHat(builder, person, isLowDetail, face);
    }
  }
  if (person.beard) {
    addBeard(builder, person, isLowDetail, face);
  }
  if (person.must && !isLowDetail) {
    addMustache(builder);
  }
}
