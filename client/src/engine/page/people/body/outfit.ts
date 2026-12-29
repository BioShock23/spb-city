// @ts-nocheck
import { bodyColorSlot } from '../mesh-builder.ts';
import { makeFaceTraits } from '../head.ts';
import { clothThickness, clothMaterial, clothDrape } from './cloth.ts';

/** нижний край верхней одежды */
const getHemY = (person, wear: number, coatKind: number) =>
  coatKind == 2
    ? 0.36
    : coatKind
      ? 0.6
      : (person.hem ??
        {
          tee: 0.855,
          shirt: 0.86,
          puff: 0.875,
          suit: 0.8,
          plaid: 0.835,
          coat: 0.8,
          skin: 0.92,
        }[wear] ??
        0.885);

/** что надето и как сидит: общие для всех частей тела величины */
export function createOutfit(person, isLowDetail: boolean) {
  const sides = isLowDetail ? 10 : 22;
  const isFemale = person.isFemale;
  const face = makeFaceTraits(person);
  const fatScale = Math.sqrt(1 + 0.45 * (person.fat || 0));
  const wear = person.wear || 'zip';
  const thickness = clothThickness[wear];
  const topMaterial = clothMaterial[wear];
  const [drape, wrinkliness] = clothDrape[wear];
  const seed = face.sd * 50;
  const topSlot = wear == 'skin' ? bodyColorSlot.skin : bodyColorSlot.top;
  const coatKind = person.coat || 0;
  const hasRibHem = !coatKind && (wear == 'zip' || wear == 'knit') && !person.vest;
  const hemY = getHemY(person, wear, coatKind);
  return {
    person,
    isLowDetail,
    isFemale,
    face,
    sides,
    fatScale,
    wear,
    thickness,
    topMaterial,
    drape,
    wrinkliness,
    seed,
    topSlot,
    coatKind,
    hasRibHem,
    ribTopY: hasRibHem ? hemY + 0.046 : hemY,
    hemY,
    skirt: person.skirt,
    isTucked: person.tuck,
    hasRoundNeck: wear == 'tee' || wear == 'knit' || wear == 'shirt',
  };
}
