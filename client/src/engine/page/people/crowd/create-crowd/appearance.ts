// @ts-nocheck
import { lerp } from '../../../../shared/math/scalar.ts';
import { pickAt } from '../../../../shared/people/crowd.ts';
import { accessoryOptionIds } from '../../accessories.ts';
import { pedestrianTypeByName } from '../kit.ts';
import { pedestrianTypes } from '../pedestrian-types.ts';

const skinColors = ['#e2b795', '#d8a888', '#ecc4a4', '#d3a07c', '#e6bfa2', '#c98f6c'];

const wearCodes = {
  zip: 1,
  tee: 2,
  coat: 3,
  suit: 4,
  puff: 5,
  knit: 6,
  plaid: 7,
  shirt: 8,
};

const totalTypeWeight = pedestrianTypes.reduce((sum, type) => sum + type.w, 0);

const parseHexColor = (hex: string) => parseInt(hex.slice(1), 16);

/** кто занят делом и не отвлекается на телефон */
const busyTypes = {
  office: 1,
  dog: 1,
  mom: 1,
  baba: 1,
  courier: 1,
  ded: 1,
  fisher: 1,
};

/** случайное число человека: одно и то же при каждом вызове с этой солью */
const personRandom = (person) => (salt: number) => {
  const hash = Math.sin(person.seed * 977.1 + salt * 37.7) * 43758.5453;
  return hash - Math.floor(hash);
};

const pickTypeIndex = (person, random, getNight) => {
  let typeIndex;
  if (person.kid || person.heightScale < 0.8) {
    typeIndex = pedestrianTypeByName.kid;
  } else {
    let roll = random(0) * totalTypeWeight;
    let i = 0;
    for (; (roll -= pedestrianTypes[i].w) > 0 && i < pedestrianTypes.length - 1;) {
      i++;
    }
    typeIndex = i;
    if (
      (person.sit || person.leader || person.isStationary || getNight() > 0.5) &&
      (pedestrianTypes[typeIndex].typeName == 'mom' ||
        (pedestrianTypes[typeIndex].typeName == 'dog' && person.sit) ||
        (pedestrianTypes[typeIndex].typeName == 'courier' && person.sit) ||
        (pedestrianTypes[typeIndex].typeName == 'baba' && (person.leader || person.isStationary)))
    ) {
      typeIndex = pedestrianTypeByName[random(9) < 0.5 ? 'guy' : 'dress'];
    }
    if (person.isFemale !== undefined && !!pedestrianTypes[typeIndex].isFemale != !!person.isFemale) {
      typeIndex = person.isFemale
        ? pickAt([pedestrianTypeByName.student, pedestrianTypeByName.lady, pedestrianTypeByName.dress], random(8))
        : pickAt([pedestrianTypeByName.guy, pedestrianTypeByName.hip, pedestrianTypeByName.office, pedestrianTypeByName.hoodie], random(8));
    }
  }
  return typeIndex;
};

const partBit = (partName: string) => 1 << accessoryOptionIds[partName];

const pickPartMask = (person, outfit, random) => {
  let partMask = 0;
  for (const [partName, chance] of [
    ['glasses', 0.45],
    ['scarf', 0.75],
    ['phones', 0.4],
    ['pack', 1],
    ['bag', 0.8],
    ['camera', 1],
    ['box', 1],
    ['cart', 1],
    ['pram', 1],
    ['dog', 1],
    ['stick', 1],
    ['rod', 1],
  ]) {
    if (outfit[partName] && random(20 + accessoryOptionIds[partName]) < chance) {
      partMask |= partBit(partName);
    }
  }
  if (person.ice) {
    partMask &= ~partBit('rod');
  }
  if (person.sit) {
    partMask &= ~(partBit('stick') | partBit('cart') | partBit('pram') | partBit('dog') | partBit('box'));
  }
  if (outfit.hat && outfit.hat != 'hidden') {
    partMask |= partBit('hat');
  }
  if (outfit.long || outfit.style == 'bob' || outfit.style == 'tail') {
    partMask |= partBit('longh');
  }
  if (outfit.coat || outfit.skirt) {
    partMask |= partBit('coat');
  }
  return partMask;
};

/** одежда вдали: ткани, длина рукава, штанин и подола в битах для шейдера */
const packClothing = (outfit) =>
  64 *
    (wearCodes[outfit.wear] +
      16 * (outfit.pantsMaterial == 10 ? 1 : outfit.pantsMaterial == 18 ? 2 : 0) +
      64 * (outfit.shoe == 'high' && !outfit.skirt ? 1 : 0) +
      128 * (outfit.vest ? 1 : 0) +
      256 * (outfit.skirt == 2 || outfit.coat == 2 ? 1 : 0) +
      512 * (outfit.bag == 3 ? 1 : 0)) +
  4 *
    ((outfit.sleeveLength ? 1 : 0) +
      2 * (outfit.shorts ? 1 : outfit.skirt && outfit.coat != 2 ? (outfit.legsc ? 3 : 2) : 0) +
      (outfit.skirtc && !outfit.coat ? 8 : 0));

/** внешность прохожего: тип, рост, вещи, цвета, походка. Зависит только от его seed и сезона */
export function describePerson(person, winterFlag: number, getNight) {
  const random = personRandom(person);
  if (person.typeIndex === undefined) {
    person.typeIndex = person.ice ? pedestrianTypeByName.fisher : pickTypeIndex(person, random, getNight);
  }
  const { typeIndex } = person;
  const type = pedestrianTypes[typeIndex];
  const outfit = winterFlag ? type.x : type.summerOutfit;
  const colors = type.pickColors(random, winterFlag);
  const isFemale = type.isFemale || ((type.typeName == 'tourist' || type.typeName == 'kid') && random(12) < 0.5);
  const partMask = pickPartMask(person, outfit, random);
  const heightScale =
    type.typeName == 'kid'
      ? ((person.heightScale * 1.84) / 1.84) * (person.heightScale < 0.9 ? 1 : 0.7)
      : lerp(type.heightRange[0], type.heightRange[1], random(13)) / 1.84;
  person.appearance = {
    w: winterFlag,
    typeIndex,
    heightScale,
    widthScale: 0.95 + random(14) * 0.12,
    partMask,
    walkClip: pickAt(type.walkClips, random(15)),
    standClip: pickAt(type.standClips, random(16)),
    speedFactor: type.speedFactor || 1,
    lookSeed: Math.floor(random(17) * 250) / 256 + (isFemale ? 2 : 0),
    buildScale: (1 + 0.18 * (outfit.fat || 0)) * (isFemale ? 0.95 : 1),
    cut: packClothing(outfit),
    outfitColors: [parseHexColor(colors[0]), parseHexColor(colors[1]), parseHexColor(colors[2]), parseHexColor(colors[5])],
    E: [
      parseHexColor(outfit.hat == 'hood' ? colors[0] : colors[4]),
      parseHexColor(colors[3]),
      parseHexColor(colors[6] || pickAt(skinColors, random(18))),
      0,
    ],
    busy: !!busyTypes[type.typeName],
    hasJacket: /zip|puff|coat/.test(outfit.wear),
    bagBit: outfit.bag == 3 ? 1 << accessoryOptionIds.bag : 0,
  };
  return person.appearance;
}
