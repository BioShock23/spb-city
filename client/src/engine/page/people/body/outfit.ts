import { bodyColorSlot } from '../mesh-builder.ts';
import { makeFaceTraits } from '../head.ts';
import { clothThickness, clothMaterial, clothDrape } from './cloth.ts';
import type { Flag } from '../../../shared/math/scalar.ts';
import type { ColorLike } from '../pose.ts';

export type Wear = keyof typeof clothThickness;

export type LegFit = 'reg' | 'wide' | 'slim' | 'tight' | 'sport' | 'roll';

export type ShoeKind = 'sneak' | 'shoe' | 'boot' | 'high' | 'kir' | 'heel';

export type HairStyle =
  | 'bald'
  | 'bob'
  | 'braid'
  | 'bun'
  | 'crop'
  | 'curly'
  | 'knot'
  | 'long'
  | 'part'
  | 'short'
  | 'side'
  | 'tail'
  | 'top';

export type HatKind =
  | 'none'
  | 'hidden'
  | 'beanie'
  | 'pom'
  | 'cap'
  | 'kepka'
  | 'ushanka'
  | 'platok'
  | 'hood'
  | 'beret'
  | 'panama'
  | 'brim'
  | 'police'
  | 'top'
  | 'helmet';

/** то, что видно на фигуре и одинаково задаётся и сетке, и описанию человека */
export interface BodyLook {
  isFemale?: Flag;
  fat?: number;
  old?: Flag;
  seed?: number;
  style?: HairStyle;
  long?: Flag;
  bald?: Flag;
  /** 2 борода длинная */
  beard?: Flag;
  must?: Flag;
  hat?: HatKind | 0;
  wear?: Wear;
  /** 1 до бедра, 2 ниже колена */
  coat?: number;
  legFit?: LegFit;
  shorts?: Flag;
  shoe?: ShoeKind;
  glasses?: Flag;
  scarf?: Flag;
  pack?: Flag;
  phones?: Flag;
  bag?: Flag;
  camera?: Flag;
  box?: Flag;
  stick?: Flag;
  umbrella?: Flag;
  phone?: Flag;
  /** 0 расслаблена, 1 сжата, 2 держит телефон, 3 раскрыта */
  rightHandPose?: number;
  leftHandPose?: number;
}

/** из чего строится сетка человека; цвета здесь только признак, что вещь есть */
export interface BodyOptions extends BodyLook {
  kid?: Flag;
  goth?: Flag;
  bangs?: Flag;
  facePreset?: number;
  hood?: Flag;
  hem?: number;
  flare?: number;
  tuck?: Flag;
  sash?: Flag;
  bare?: Flag;
  /** 0 голая рука, 1 короткий, 2 длинный */
  sleeveLength?: number;
  skirt?: Flag;
  skirtc?: ColorLike | Flag;
  skirtFlare?: number;
  skirtMaterial?: number;
  /** штаны цвета кожи */
  pskin?: Flag;
  pantsMaterial?: number;
  legsc?: ColorLike | Flag;
  hatc?: ColorLike | Flag;
  belt?: ColorLike | Flag;
  vest?: ColorLike | Flag;
  stripe?: ColorLike | Flag;
  glove?: ColorLike | Flag;
  cart?: Flag;
  pram?: Flag;
  dog?: Flag;
  rod?: Flag;
  furh?: Flag;
  two?: Flag;
  /** вершины вещей помечаются номером, чтобы толпа их прятала */
  opts?: Flag;
}

export type Outfit = ReturnType<typeof createOutfit>;

/** нижний край верхней одежды */
const getHemY = (person: BodyOptions, wear: Wear, coatKind: number) =>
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
        }[wear as string as 'tee'] ??
        0.885);

/** что надето и как сидит: общие для всех частей тела величины */
export function createOutfit(person: BodyOptions, isLowDetail: boolean) {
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
