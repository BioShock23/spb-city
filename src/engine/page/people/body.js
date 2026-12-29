import { vectorLength } from '../../shared/math/vector-length.js';
import {
  SkinMeshBuilder,
  bodyColorSlot,
  bodyMaterial,
  gaussianBump,
  makeSpline,
  makeSuperellipseRing,
  smoothStep,
} from './mesh-builder.js';
import {
  addBeard,
  addFallingHair,
  addHair,
  addHairShell,
  addMustache,
  getHeadAngle,
  getHeadSurfacePoint,
  hashNoise,
  headBone,
  headOcclusion,
  headRingHeights,
  headRingHeightsCoarse,
  longHairBone,
  makeFaceTraits,
  shortHairlineHeight,
} from './head.js';
import { addHat } from './hats.js';
import { addAccessories } from './accessories.js';
import { clampUnit, lerp } from '../../shared/math/scalar.js';

const maleTorsoProfile = makeSpline([
  [0.8, 0.152, 0.098, 0.114],
  [0.86, 0.167, 0.107, 0.128],
  [0.93, 0.17, 0.111, 0.124],
  [1, 0.161, 0.111, 0.108],
  [1.08, 0.15, 0.111, 0.097],
  [1.16, 0.152, 0.112, 0.099],
  [1.24, 0.162, 0.118, 0.108],
  [1.32, 0.169, 0.125, 0.117],
  [1.38, 0.173, 0.12, 0.12],
  [1.43, 0.168, 0.103, 0.115],
  [1.465, 0.148, 0.083, 0.105],
  [1.49, 0.115, 0.067, 0.093],
  [1.515, 0.082, 0.056, 0.079],
  [1.54, 0.065, 0.052, 0.068],
  [1.57, 0.0595, 0.051, 0.062],
  [1.61, 0.057, 0.04, 0.056],
]);

const femaleTorsoProfile = makeSpline([
  [0.8, 0.16, 0.098, 0.124],
  [0.86, 0.175, 0.106, 0.139],
  [0.93, 0.176, 0.108, 0.134],
  [1, 0.156, 0.106, 0.11],
  [1.08, 0.133, 0.1, 0.089],
  [1.14, 0.129, 0.098, 0.086],
  [1.22, 0.14, 0.108, 0.096],
  [1.3, 0.152, 0.118, 0.105],
  [1.36, 0.157, 0.112, 0.109],
  [1.41, 0.155, 0.096, 0.107],
  [1.445, 0.144, 0.079, 0.1],
  [1.475, 0.117, 0.063, 0.09],
  [1.5, 0.079, 0.05, 0.075],
  [1.525, 0.056, 0.044, 0.063],
  [1.56, 0.05, 0.043, 0.055],
  [1.61, 0.049, 0.036, 0.05],
]);

const childTorsoProfile = makeSpline([
  [0.8, 0.15, 0.108, 0.118],
  [0.86, 0.158, 0.118, 0.127],
  [0.93, 0.158, 0.124, 0.121],
  [1, 0.153, 0.127, 0.108],
  [1.08, 0.149, 0.127, 0.101],
  [1.18, 0.148, 0.122, 0.102],
  [1.28, 0.151, 0.116, 0.106],
  [1.36, 0.15, 0.105, 0.107],
  [1.42, 0.145, 0.092, 0.104],
  [1.465, 0.126, 0.077, 0.096],
  [1.5, 0.09, 0.061, 0.083],
  [1.535, 0.059, 0.048, 0.064],
  [1.57, 0.051, 0.044, 0.054],
  [1.61, 0.05, 0.038, 0.05],
]);

export const getTorsoBones = (point) =>
  point[1] > 0.97
    ? [0, 1, clampUnit((point[1] - 0.97) / 0.13)]
    : [0, point[0] > 0 ? 7 : 9, 0.62 * smoothStep(0.93, 0.45, point[1]) * smoothStep(0, 0.07, Math.abs(point[0]))];

export const clothThickness = {
  tee: 0.006,
  shirt: 0.007,
  knit: 0.014,
  zip: 0.017,
  suit: 0.016,
  coat: 0.024,
  puff: 0.034,
  plaid: 0.011,
  skin: 0,
};

const clothMaterial = {
  tee: bodyMaterial.tee,
  shirt: bodyMaterial.silk,
  knit: bodyMaterial.knit,
  zip: bodyMaterial.zip,
  suit: bodyMaterial.suit,
  coat: bodyMaterial.coat,
  puff: bodyMaterial.puff,
  plaid: bodyMaterial.plaid,
  skin: bodyMaterial.skin,
};

const clothDrape = {
  tee: [0.75, 1],
  shirt: [0.2, 0.7],
  knit: [0.6, 0.8],
  zip: [0.7, 1],
  suit: [0.3, 0.35],
  coat: [0.45, 0.45],
  puff: [0.8, 0.25],
  plaid: [0.75, 1],
  skin: [0, 0],
};

const cachedTorsoSection = [0, 0, 0];

let cachedTorsoPerson = 0;

let cachedTorsoY = 0;

let cachedTorsoDrape = 0;

/** полуширина, перед и спина туловища на высоте */
const getTorsoSection = (person, y, drape = 0) => {
  if (person === cachedTorsoPerson && y === cachedTorsoY && drape === cachedTorsoDrape) {
    return cachedTorsoSection;
  }
  cachedTorsoPerson = person;
  cachedTorsoY = y;
  cachedTorsoDrape = drape;
  const profile = person.kid ? childTorsoProfile : person.isFemale ? femaleTorsoProfile : maleTorsoProfile;
  const fat = person.fat || 0;
  y = Math.max(y, 0.8);
  let [halfWidth, frontDepth, backDepth] = profile(y);
  if (fat) {
    const belly = gaussianBump(y - 1.04, 0.2) * fat;
    halfWidth *= 1 + 0.3 * belly + 0.07 * fat;
    frontDepth *= 1 + 0.85 * belly + 0.06 * fat;
    backDepth *= 1 + 0.22 * belly + 0.1 * fat;
    if (y > 1.44) {
      halfWidth += 0.01 * fat;
      frontDepth += 0.008 * fat;
    }
  }
  if (person.old) {
    backDepth += 0.022 * gaussianBump(y - 1.42, 0.1);
    frontDepth += 0.018 * gaussianBump(y - 1.03, 0.1) - 0.01 * gaussianBump(y - 1.38, 0.09);
  }
  if (drape && y < 1.32) {
    const [chestWidth, chestFront, chestBack] = profile(1.32);
    const hang =
      drape * smoothStep(1.32, 1.18, y) * (person.isFemale ? 0.72 : 1) * (1 - 0.75 * (person.sash ? gaussianBump(y - 1.06, 0.09) : 0));
    const fatScale = 1 + 0.07 * fat;
    halfWidth = Math.max(halfWidth, lerp(halfWidth, chestWidth * fatScale, hang));
    frontDepth = Math.max(frontDepth, lerp(frontDepth, chestFront * fatScale + (person.isFemale ? 0.01 : 0), hang * 0.9));
    backDepth = Math.max(backDepth, lerp(backDepth, chestBack * fatScale, hang * 0.75));
  }
  cachedTorsoSection[0] = halfWidth;
  cachedTorsoSection[1] = frontDepth;
  cachedTorsoSection[2] = backDepth;
  return cachedTorsoSection;
};

export const getTorsoEllipse = (person, y) => {
  const [halfWidth, frontDepth, backDepth] = getTorsoSection(person, y, (clothDrape[person.wear || 'zip'] || clothDrape.zip)[0]);
  return [halfWidth, (frontDepth + backDepth) / 2, (frontDepth - backDepth) / 2];
};

const torsoSquareness = 2 / 2.25;

/** точка поверхности туловища с грудью и складками спины */
const getTorsoPoint = (person, y, angle, offset, drape) => {
  const [halfWidth, frontDepth, backDepth] = getTorsoSection(person, y, drape);
  const sinAngle = Math.sin(angle);
  const cosAngle = Math.cos(angle);
  const x = Math.sign(sinAngle) * Math.abs(sinAngle) ** torsoSquareness * (halfWidth + offset);
  const absX = Math.abs(x);
  const reliefScale = 1 - 0.45 * drape;
  let z = cosAngle > 0 ? cosAngle ** torsoSquareness * (frontDepth + offset) : -((-cosAngle) ** torsoSquareness) * (backDepth + offset);
  if (cosAngle > 0) {
    z +=
      cosAngle *
      reliefScale *
      (person.isFemale
        ? 0.026 * gaussianBump(y - 1.292, 0.052) * gaussianBump(absX - 0.07, 0.05) -
          0.005 * gaussianBump(y - 1.3, 0.05) * gaussianBump(absX, 0.022)
        : person.kid
          ? 0
          : 0.0075 * gaussianBump(y - 1.345, 0.05) * gaussianBump(absX - 0.075, 0.05) -
            0.005 * gaussianBump(absX, 0.014) * gaussianBump(y - 1.33, 0.09));
    if (!person.kid) {
      z +=
        0.0042 *
          gaussianBump(y - 1.462 + 0.1 * Math.max(0, absX - 0.03) * -1, 0.008) *
          smoothStep(0.018, 0.035, absX) *
          smoothStep(0.15, 0.1, absX) -
        0.007 * gaussianBump(absX, 0.017) * gaussianBump(y - 1.47, 0.014);
    }
    if (!person.isFemale && !person.kid) {
      z += 0.003 * gaussianBump(absX, 0.012) * gaussianBump(y - 1.545, 0.012);
    }
  } else {
    z -=
      -cosAngle *
      reliefScale *
      (-0.007 * gaussianBump(absX, 0.022) * smoothStep(0.95, 1.05, y) * smoothStep(1.5, 1.4, y) +
        0.006 * gaussianBump(absX - 0.085, 0.045) * gaussianBump(y - 1.36, 0.07) +
        0.01 * gaussianBump(absX - 0.075, 0.045) * gaussianBump(y - 0.875, 0.05));
  }
  return [x, y, z];
};

/** вся сетка человека: голова, одежда, руки, ноги, вещи */
export function buildPersonMesh(person = {}, isDetailed = 1) {
  const builder = new SkinMeshBuilder();
  const isLowDetail = !isDetailed;
  const sides = isLowDetail ? 10 : 22;
  const isFemale = person.isFemale;
  const face = makeFaceTraits(person);
  const legSides = isLowDetail ? 6 : 12;
  const fatScale = Math.sqrt(1 + 0.45 * (person.fat || 0));
  const wear = person.wear || 'zip';
  const thickness = clothThickness[wear];
  const topMaterial = clothMaterial[wear];
  const slots = bodyColorSlot;
  const [drape, wrinkliness] = clothDrape[wear];
  const seed = face.sd * 50;
  const randomAt = (salt) => hashNoise(seed + salt);
  const collarBones = [1, 1, 0];
  const topSlot = wear == 'skin' ? slots.skin : slots.top;
  const coatKind = person.coat || 0;
  const isBareArms = person.bare;
  const hasRibHem = !coatKind && (wear == 'zip' || wear == 'knit') && !person.vest;
  const hemY =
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
  const skirt = person.skirt;
  const isTucked = person.tuck;
  const getRingAngle = (i) => (i / sides) * 2 * Math.PI;
  const makeTorsoRing = (y, offset, ringDrape = drape) =>
    Array.from(
      {
        length: sides,
      },
      (unused, j) => getTorsoPoint(person, typeof y == 'function' ? y(getRingAngle(j)) : y, getRingAngle(j), offset, ringDrape),
    );
  {
    const headSides = isLowDetail ? 9 : 24;
    const headRings = (isLowDetail ? headRingHeightsCoarse : headRingHeights).map((y) =>
      Array.from(
        {
          length: headSides,
        },
        (unused, j) => getHeadSurfacePoint(y, getHeadAngle(j, headSides), face),
      ),
    );
    builder.skin(
      headRings,
      slots.skin,
      face.age == 1 ? bodyMaterial.faceO : person.kid ? bodyMaterial.faceK : bodyMaterial.face,
      headBone,
      {
        capStart: 1,
        capEnd: 1,
        ao: headOcclusion,
      },
    );
    const isOpenNeck = wear == 'tee' || wear == 'shirt' || wear == 'knit' || wear == 'skin' || wear == 'plaid';
    const neckSides = isLowDetail ? 6 : 16;
    builder.skin(
      (isLowDetail
        ? [1.44, 1.52, 1.61]
        : isOpenNeck
          ? [1.405, 1.435, 1.455, 1.468, 1.482, 1.5, 1.525, 1.56, 1.615]
          : [1.47, 1.5, 1.54, 1.575, 1.615]
      ).map((y) =>
        Array.from(
          {
            length: neckSides,
          },
          (unused, j) => getTorsoPoint(person, y, (j / neckSides) * 2 * Math.PI, -0.0015, 0),
        ),
      ),
      slots.skin,
      bodyMaterial.skin,
      (point) => [1, 2, smoothStep(1.47, 1.58, point[1])],
      {
        ao: (point) => 1 - 0.45 * smoothStep(1.5, 1.57, point[1]) * smoothStep(-0.06, 0.05, point[2]),
      },
    );
    if (!isLowDetail) {
      for (const side of [-1, 1]) {
        const earX = side * 0.0755 * face.w;
        builder.blob(earX, 1.688, -0.012, 0.0085, 0.0315, 0.0165, slots.skin, bodyMaterial.skin, headBone, 7, 5, 0.9);
        builder.blob(earX + side * 0.0062, 1.694, -0.008, 0.0045, 0.019, 0.0092, slots.skin, bodyMaterial.skin, headBone, 5, 2, 0.42);
      }
    }
  }
  if (!person.hat || person.hat == 'none') {
    addHair(builder, person, isLowDetail, face);
  } else {
    if (person.hat != 'hood' && person.hat != 'platok' && !person.bald && (person.hat != 'ushanka' || isFemale)) {
      const style = person.style || (person.long ? 'long' : isFemale ? 'bob' : 'short');
      const seed = face.sd * 40;
      if (style == 'long' || style == 'bob') {
        addFallingHair(builder, person, isLowDetail, face, {
          sides: isLowDetail ? 10 : 26,
          clumpNoise: (angle, t) => Math.abs(Math.sin(angle * 4.5 + seed + t * 2)),
          shadeAt: isLowDetail ? 0 : (degrees, t, angle) => 0.72 + 0.28 * Math.abs(Math.sin(angle * 4.5 + seed + t * 2)),
          randomAt: (salt) => hashNoise(seed + salt),
          top: 1.79,
          thickness: 0.013,
        });
      } else {
        addHairShell(builder, face, slots.hair, bodyMaterial.hair, {
          sides: isLowDetail ? 8 : 22,
          r: 3,
          top: 1.77,
          hairlineAt: (degrees, angle) => shortHairlineHeight(degrees) + (isLowDetail ? 0 : 0.004 * Math.sin(angle * 17 + seed)),
          thicknessAt: (degrees, t) => (t > 0.99 ? 0.001 : 0.0075),
        });
        if (style == 'tail' && !isLowDetail) {
          builder.tube(
            [
              [0, 1.7, -0.098, 0.018],
              [0, 1.68, -0.135, 0.024],
              [0, 1.58, -0.15, 0.024],
              [0, 1.47, -0.158, 0.008],
            ],
            slots.hair,
            bodyMaterial.hair,
            longHairBone,
            6,
          );
        }
      }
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
  const hasRoundNeck = wear == 'tee' || wear == 'knit' || wear == 'shirt';
  const neckDip = hasRoundNeck ? (person.isFemale ? 0.05 : 0.044) : 0;
  const getCollarY = (angle) =>
    (person.kid ? 1.528 : hasRoundNeck ? (person.isFemale ? 1.508 : 1.519) : 1.512) -
    (person.isFemale ? 0.01 : 0) -
    neckDip * ((1 + Math.cos(angle)) / 2) ** 2.2;
  const ribTopY = hasRibHem ? hemY + 0.046 : hemY;
  const getFoldDepth = (y, angle) => {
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
  const getQuiltOffset = (y) => 0.0105 * (Math.abs(Math.sin((y * Math.PI) / 0.085)) ** 0.6 - 0.75);
  const coatFlare = (person.flare ?? 1) * (coatKind ? (coatKind == 2 ? 0.17 : 0.09) : 0.05);
  const getTopPoint = (y, angle, extraOffset = 0) => {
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
      ? (ring) =>
          ring.map((point) => {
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
      : (keepRing) => keepRing;
  {
    const heights = [];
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
      rings.unshift(rings[0].map((point) => [point[0] * 0.9, point[1] + 0.03, point[2] * 0.9, 0.45]));
    }
    builder.skin(rings, topSlot, topMaterial, getTorsoBones);
  }
  if (hasRibHem) {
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
  if (!skirt) {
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
      person.pskin ? slots.skin : slots.pants,
      person.pskin ? bodyMaterial.skin : (person.pantsMaterial ?? bodyMaterial.denim),
      [0, 0, 0],
      {
        ao: (point) => 1 - 0.45 * smoothStep(0.09, 0, Math.abs(point[0])) * smoothStep(0.86, 0.79, point[1]),
      },
    );
  }
  const getFrontPoint = (x, y, offset, occlusion = 1) => {
    const halfWidth = getTorsoSection(person, y, drape)[0] + thickness;
    const sinAngle = Math.min(0.999, (Math.abs(x) / halfWidth) ** (1 / torsoSquareness));
    const point = getTopPoint(y, Math.sign(x) * Math.asin(sinAngle), offset);
    point[3] = occlusion;
    return point;
  };
  const getSurfacePoint = (y, angle, offset, occlusion = 1) => {
    const point = getTorsoPoint(person, y, angle, offset, 0);
    point[3] = occlusion;
    return point;
  };
  const addCollar = (
    colorSlot,
    material,
    {
      baseY = 1.505,
      height: collarHeight = 0.036,
      w: backWidth = 0.01,
      frontWidth = backWidth,
      tipDrop = 0.03,
      gap: frontGap = 0.3,
      standOff = 0.004,
      downDrop = 0.01,
      tipSweep = 0.42,
    },
  ) => {
    const femaleShift = person.isFemale ? -0.01 : 0;
    builder.skin(
      Array.from(
        {
          length: 4,
        },
        (unused, row) =>
          Array.from(
            {
              length: 17,
            },
            (unused, j) => {
              const fromBack = (j / 16 - 0.5) * 2 * (Math.PI - frontGap);
              const frontness = (1 - Math.cos(fromBack)) / 2;
              const angle = Math.PI + fromBack;
              const topY = baseY + collarHeight - 0.016 * frontness * frontness + femaleShift;
              return row == 0
                ? getSurfacePoint(baseY - 0.02 * frontness * frontness + femaleShift, angle, standOff, 0.6)
                : row == 1
                  ? getSurfacePoint(topY, angle, standOff + 0.004, 0.95)
                  : row == 2
                    ? getSurfacePoint(topY - 0.003, angle, standOff + 0.01)
                    : getSurfacePoint(
                        baseY - downDrop - tipDrop * frontness ** 6 - 0.01 * frontness + femaleShift,
                        angle - Math.sign(fromBack) * tipSweep * frontness ** 6,
                        lerp(backWidth, frontWidth, frontness ** 3),
                        0.92,
                      );
            },
          ),
      ),
      colorSlot,
      material,
      collarBones,
      {
        open: 1,
      },
    );
  };
  if (isLowDetail) {
    if (wear != 'tee' && wear != 'skin') {
      builder.skin(
        [1.49, 1.545].map((y) => makeTorsoRing(y, 0.012, 0)),
        wear == 'suit' ? slots.light : topSlot,
        bodyMaterial.plain,
        collarBones,
      );
    }
  } else {
    if (hasRoundNeck) {
      const isKnit = wear == 'knit';
      const thickness2 = isKnit ? 0.006 : 0.002;
      builder.skin(
        [
          [isKnit ? -0.018 : -0.01, thickness * 0.7 + thickness2 * 0.4],
          [-0.003, thickness * 0.6 + thickness2 + 0.0005],
          [0.003, thickness * 0.6 + thickness2 * 0.6],
          [0.003, 0.0005],
          [-0.012, -0.001],
        ].map(([dy, offset], row) =>
          Array.from(
            {
              length: sides,
            },
            (unused, j) => getSurfacePoint(getCollarY(getRingAngle(j)) + dy, getRingAngle(j), offset, row > 2 ? 0.7 : 1),
          ),
        ),
        topSlot,
        isKnit ? bodyMaterial.rib : topMaterial,
        collarBones,
      );
    }
    if (wear == 'plaid') {
      addCollar(topSlot, bodyMaterial.plaid, {
        gap: 0.3,
        standOff: 0.006,
        w: thickness + 0.004,
        frontWidth: thickness + 0.008,
      });
    }
    if (wear != 'puff') {
      if (wear == 'suit' || (wear == 'coat' && coatKind < 1 && !person.vest)) {
        addCollar(slots.light, bodyMaterial.plain, {
          baseY: 1.505,
          height: 0.036,
          w: 0.01,
          frontWidth: 0.0125,
          tipDrop: 0.02,
          gap: 0.16,
          standOff: 0.003,
          downDrop: -0.006,
          tipSweep: 0.1,
        });
        addCollar(topSlot, bodyMaterial.plain, {
          baseY: 1.496,
          height: 0.037,
          w: thickness + 0.008,
          frontWidth: thickness + 0.012,
          tipDrop: 0.004,
          gap: 0.46,
          standOff: 0.013,
          downDrop: 0.026,
          tipSweep: 0.1,
        });
        if (wear == 'suit') {
          const buttonOffset = thickness * 0.6 + 0.004;
          builder.blob(
            0,
            1.487,
            getFrontPoint(0, 1.487, buttonOffset)[2] - 0.004,
            0.0125,
            0.014,
            0.009,
            topSlot,
            bodyMaterial.suit,
            collarBones,
            6,
            3,
          );
        }
      } else if (coatKind) {
        addCollar(topSlot, bodyMaterial.plain, {
          baseY: 1.494,
          height: 0.046,
          w: thickness + 0.008,
          frontWidth: thickness + 0.011,
          tipDrop: 0,
          gap: 0.74,
          standOff: 0.014,
          downDrop: 0.034,
        });
      }
    }
    if ((wear == 'suit' || wear == 'coat') && !person.vest) {
      const isSuit = wear == 'suit';
      const lapelBottomY = isSuit ? 1.13 : 1.24;
      const getLapelEdge = (y) => Math.min((y - lapelBottomY) * (isSuit ? 0.25 : 0.28), 0.052 - 0.25 * Math.max(0, y - 1.42));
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
    if (person.sash) {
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
      builder.box(0, 1.028, getFrontPoint(0, 1.05, 0.014)[2], 0.05, 0.044, 0.008, slots.dark, bodyMaterial.gloss, collarBones);
    }
    if ((coatKind && wear != 'puff') || wear == 'suit') {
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
    if ((wear == 'zip' && !person.hood) || wear == 'puff') {
      const isPuffer = wear == 'puff';
      const collarHeight = isPuffer ? 0.056 : 0.04;
      builder.skin(
        [
          [1.494, thickness * 0.75],
          [1.51, isPuffer ? 0.024 : 0.014],
          [1.512 + collarHeight * 0.55, isPuffer ? 0.028 : 0.013],
          [1.512 + collarHeight, isPuffer ? 0.022 : 0.013],
          [1.511 + collarHeight, isPuffer ? 0.01 : 0.008],
          [1.505, 0.004],
        ].map(([y, offset], row) =>
          Array.from(
            {
              length: sides,
            },
            (unused, j) => {
              const frontness = Math.max(0, Math.cos(getRingAngle(j)));
              return getSurfacePoint(
                y - (row > 1 && row < 5 ? 0.014 * frontness * frontness : 0) - (person.isFemale ? 0.008 : 0),
                getRingAngle(j),
                offset,
                row > 3 ? 0.6 : 1,
              );
            },
          ),
        ),
        topSlot,
        isPuffer ? bodyMaterial.puff : bodyMaterial.rib,
        collarBones,
      );
    }
    if (person.hood) {
      const isPuffer = wear == 'puff';
      const nodeCount = 13;
      builder.skin(
        Array.from(
          {
            length: nodeCount,
          },
          (unused, i) => {
            const angle = (i / (nodeCount - 1) - 0.5) * 2 * 2.62;
            const cosAngle = Math.cos(angle);
            const frontness = (1 - cosAngle) / 2;
            const radius = lerp(0.031, 0.013, frontness ** 1.5) * (1 + 0.1 * Math.sin(angle * 5 + seed));
            const x = Math.sin(angle) * (0.098 + (isPuffer ? 0.008 : 0));
            const y = 1.507 + 0.016 * cosAngle - 0.03 * frontness * frontness;
            const z = -0.018 - (cosAngle > 0 ? cosAngle * 0.092 : cosAngle * 0.088) - (isPuffer ? 0.006 : 0);
            const sinAngle = Math.sin(angle);
            const backness = -cosAngle;
            return Array.from(
              {
                length: 7,
              },
              (unused, k) => {
                const turn = (k / 7) * 2 * Math.PI;
                const radial = Math.cos(turn) * radius;
                const vertical = Math.sin(turn) * radius * 1.15;
                return [x + sinAngle * radial, y + vertical, z + backness * radial, 0.75 + 0.25 * Math.max(0, Math.sin(turn))];
              },
            );
          },
        ),
        topSlot,
        isPuffer ? bodyMaterial.puff : bodyMaterial.tee,
        collarBones,
        {
          capStart: 1,
          capEnd: 1,
        },
      );
      builder.skin(
        [
          [1.325, 0.02, 0.012, -0.142],
          [1.345, 0.062, 0.022, -0.15],
          [1.4, 0.1, 0.036, -0.146],
          [1.455, 0.112, 0.044, -0.13],
          [1.5, 0.104, 0.036, -0.112],
        ].map(([y, radiusX, radiusZ, centerZ]) =>
          makeSuperellipseRing(y, 0, centerZ - thickness * 0.6, radiusX * (1 + 0.03 * Math.sin(y * 90)), radiusZ, 12, 2.3),
        ),
        topSlot,
        isPuffer ? bodyMaterial.puff : bodyMaterial.tee,
        collarBones,
        {
          capStart: 1,
        },
      );
      if (person.furh) {
        builder.tube(
          Array.from(
            {
              length: 13,
            },
            (unused, i) => {
              const angle = (i / 12 - 0.5) * 4.4;
              return [Math.sin(angle) * 0.118, 1.525 - 0.018 * (1 - Math.cos(angle)), -0.03 - Math.cos(angle) * 0.105, 0.021];
            },
          ),
          slots.accessory,
          bodyMaterial.fur,
          collarBones,
          6,
        );
      }
      if (!isPuffer) {
        for (const side of [-1, 1]) {
          const cordPath = [1.462, 1.43, 1.39, 1.345 - 0.01 * side].map((y, i) => {
            const point = getFrontPoint(side * (0.03 + 0.004 * i), y, 0.004);
            return [point[0], point[1], point[2], i == 3 ? 0.0045 : 0.0028];
          });
          builder.tube(cordPath, slots.light, bodyMaterial.plain, collarBones, 4);
        }
      }
    }
    if (wear == 'zip' && person.hood && !person.vest) {
      for (const side of [-1, 1]) {
        builder.skin(
          [
            [1.075, 0.022, 0.06],
            [1.045, 0.012, 0.092],
            [1, 0.01, 0.118],
            [0.955, 0.01, 0.12],
          ].map(([y, innerX, outerX]) => [
            getFrontPoint(side * innerX, y, 0.001, 0.7),
            getFrontPoint(side * (innerX + 0.004), y, 0.0065),
            getFrontPoint(side * outerX, y, 0.0065),
            getFrontPoint(side * (outerX + 0.004), y, -0.001, 0.4),
          ]),
          topSlot,
          bodyMaterial.tee,
          getTorsoBones,
          {
            open: 1,
          },
        );
      }
    }
  }
  if (skirt && coatKind != 2) {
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
      person.skirtc ? slots.belt : slots.top,
      skirtMaterial,
      (point) =>
        point[1] > 0.97
          ? getTorsoBones(point)
          : [
              0,
              point[0] > 0 ? 7 : 9,
              (skirt == 2 ? 0.9 : 0.72) * smoothStep(0.95, 0.62, point[1]) * smoothStep(0, 0.055, Math.abs(point[0])),
            ],
    );
  }
  if (isTucked && skirt && !isLowDetail) {
    builder.skin(
      [
        [1.022, 0.002],
        [1.026, 0.01],
        [1.052, 0.01],
        [1.056, 0.002],
      ].map(([y, offset]) => makeTorsoRing(y, offset + 0.006, 0.1)),
      person.skirtc ? slots.belt : slots.top,
      bodyMaterial.plain,
      collarBones,
      {
        ao: 0.8,
      },
    );
  }
  if (person.belt && !skirt) {
    builder.skin(
      [1, 1.045].map((y) => makeTorsoRing(y, thickness + 0.009)),
      slots.belt,
      bodyMaterial.leather,
      collarBones,
    );
  }
  if (person.vest) {
    const addVestBand = (bottomY, topY, colorSlot, material, offset) =>
      builder.skin(
        (colorSlot == slots.vest && !isLowDetail
          ? [bottomY, 1.04, 1.1, 1.16, 1.22, 1.28, 1.34, 1.39, topY, 1.475, 1.6]
          : colorSlot == slots.vest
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
                colorSlot == slots.vest ? Math.min(y, getCollarY(angle) - 0.01 - 0.12 * ((1 + Math.cos(angle)) / 2) ** 9) : y,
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
    addVestBand(0.96, 1.445, slots.vest, bodyMaterial.tee, 0.01);
    if (person.stripe) {
      addVestBand(1.1, 1.15, slots.stripe, bodyMaterial.refl, 0.013);
      addVestBand(1.24, 1.29, slots.stripe, bodyMaterial.refl, 0.013);
    }
  }
  const sleeveLength = isBareArms ? 0 : (person.sleeveLength ?? 2);
  const armScale = (person.kid ? 0.84 : isFemale ? 0.83 : 0.98) * (person.fat < 0 ? 1 + 0.2 * person.fat : 1);
  const shoulderShift = person.kid ? -0.02 : isFemale ? -0.014 : -0.009;
  for (const side of [1, -1]) {
    const upperArmBone = side > 0 ? 3 : 5;
    const armSides = isLowDetail ? 5 : 10;
    const getArmBones = (point) =>
      point[1] > 1.24
        ? [1, upperArmBone, clampUnit(smoothStep(-0.1, 1.1, (Math.abs(point[0]) - shoulderShift - 0.145) / 0.06 + (1.43 - point[1]) / 0.1))]
        : point[1] > 1
          ? [upperArmBone, upperArmBone + 1, smoothStep(1.22, 1.08, point[1])]
          : [upperArmBone + 1, side > 0 ? 20 : 21, smoothStep(0.965, 0.89, point[1])];
    const addSleeve = (topY, bottomY, extraRadius, colorSlot, material, { cuff: cuffLift, flare: cuffFlare = 0, quil: isQuilted } = {}) => {
      const sections = [];
      for (const section of sleeveSections) {
        if ((section[1] <= topY + 0.000001 && section[1] >= bottomY - 0.000001) || (section[4] && topY > 1.45)) {
          sections.push(section);
        }
      }
      if (sections[sections.length - 1][1] > bottomY + 0.012) {
        const index = sleeveSections.indexOf(sections[sections.length - 1]);
        const last = sleeveSections[index];
        const next = sleeveSections[index + 1];
        if (next) {
          const t = (last[1] - bottomY) / (last[1] - next[1]);
          sections.push(last.map((component, i) => (i == 4 ? 0 : lerp(component, next[i], t))));
        } else {
          sections.push([last[0] + 0.0005, bottomY, last[2], last[3], 0]);
        }
      }
      let usedSections = sections;
      if (isLowDetail) {
        usedSections = sections.filter((unused, i) => i % 3 == 1 || i == 0 || i == sections.length - 1);
      }
      const rings = usedSections.map((section, i) => {
        const [x, y, radiusX, radiusZ] = section;
        const sectionIndex = sleeveSections.indexOf(section);
        const previous = sectionIndex > 0 ? sleeveSections[sectionIndex - 1] : usedSections[Math.max(0, i - 1)];
        const next =
          sectionIndex >= 0 && sectionIndex < sleeveSections.length - 1
            ? sleeveSections[sectionIndex + 1]
            : usedSections[Math.min(usedSections.length - 1, i + 1)];
        let dx = next[0] - previous[0];
        let dy = next[1] - previous[1];
        const magnitude = vectorLength(dx, dy) || 1;
        dx /= magnitude;
        dy /= magnitude;
        const girth = armScale * (y > 1.25 ? fatScale ** 0.6 : fatScale ** 0.4);
        const shoulderTaper = y > 1.4 ? lerp(0.45, 1, smoothStep(1.45, 1.4, y)) : 1;
        const z = y < 1.12 ? 0.007 * smoothStep(1.12, 1, y) : -0.003;
        return Array.from(
          {
            length: armSides,
          },
          (unused, j) => {
            const angle = (j / armSides) * 2 * Math.PI;
            const cosAngle = Math.cos(angle);
            const sinAngle = Math.sin(angle);
            let extra = extraRadius * shoulderTaper + cuffFlare * smoothStep(1.36, bottomY, y);
            if (!isLowDetail && extraRadius) {
              extra += isQuilted
                ? getQuiltOffset(y) * 0.8 * smoothStep(1.45, 1.36, y)
                : wrinkliness *
                  (0.005 * gaussianBump(y - 1.145, 0.06) * Math.sin(y * 118 + angle + seed) * (1 + 0.8 * cosAngle) +
                    0.0055 * smoothStep(1.04, 0.95, y) * Math.sin(y * 150 + angle * 2 + side * seed) +
                    0.0025 * Math.sin(angle * 3 + y * 14 + seed));
            }
            const normalX = -dy * sinAngle;
            const normalY = dx * sinAngle;
            const ringRadiusX = radiusX * girth + extra;
            const ringRadiusZ = radiusZ * girth + extra;
            return [
              side * (x + shoulderShift + normalX * ringRadiusX),
              y + normalY * ringRadiusX,
              z + cosAngle * ringRadiusZ,
              1 + clampUnit(extra - extraRadius * shoulderTaper, -0.008, 0) * 30,
            ];
          },
        );
      });
      if (cuffLift !== 0) {
        const lastRing = rings[rings.length - 1];
        rings.push(
          lastRing.map((point) => [
            side * (sleeveSections[12][0] + shoulderShift) * 0 +
              (point[0] - side * (usedSections[usedSections.length - 1][0] + shoulderShift)) * 0.72 +
              side * (usedSections[usedSections.length - 1][0] + shoulderShift),
            point[1] + (cuffLift ?? 0.004),
            point[2] * 0.72 + 0.002,
            0.45,
          ]),
        );
      }
      builder.skin(rings, colorSlot, material, getArmBones, {
        capStart: 1,
        ao: (point) => 1 - 0.35 * gaussianBump(point[1] - 1.34, 0.08) * smoothStep(0.195, 0.155, Math.abs(point[0])),
      });
    };
    const sleeveMaterial =
      wear == 'zip' || wear == 'suit' || wear == 'coat' ? bodyMaterial.plain : wear == 'shirt' ? bodyMaterial.tee : topMaterial;
    if (sleeveLength < 2) {
      addSleeve(sleeveLength ? 1.33 : 1.6, 0.925, 0, slots.skin, bodyMaterial.skin, {
        cuff: 0,
      });
    }
    if (sleeveLength == 1) {
      addSleeve(1.6, 1.235, thickness + 0.001, topSlot, wear == 'shirt' ? bodyMaterial.tee : topMaterial, {
        cuff: 0.02,
        flare: wear == 'shirt' ? 0.002 : 0.007,
      });
    } else if (sleeveLength) {
      const hasCuff = hasRibHem || wear == 'puff';
      addSleeve(
        1.6,
        hasCuff ? 0.965 : wear == 'suit' ? 0.945 : 0.925,
        thickness * (isFemale ? 0.5 : 0.6) + 0.003,
        topSlot,
        sleeveMaterial,
        {
          quil: wear == 'puff',
        },
      );
      if (hasCuff && !isLowDetail) {
        addSleeve(0.985, 0.925, 0.0045, topSlot, bodyMaterial.rib);
      } else if (wear == 'suit' && !isLowDetail) {
        addSleeve(0.985, 0.928, 0.0035, slots.light, bodyMaterial.plain);
      } else if (wear == 'plaid' && !isLowDetail) {
        addSleeve(0.985, 0.925, 0.0065, topSlot, bodyMaterial.plaid);
      }
    }
    addHand(builder, side, person, isLowDetail);
  }
  const legFit = person.legFit || 'reg';
  const isTallShoe = person.shoe == 'high' || person.shoe == 'kir';
  const legLooseness = skirt
    ? 0
    : legFit == 'wide'
      ? 0.02
      : legFit == 'slim'
        ? -0.003
        : legFit == 'tight'
          ? -0.01
          : legFit == 'sport'
            ? 0.007
            : 0.005;
  const shortsBottomY = person.shorts ? 0.56 : 0;
  const childScale = person.kid ? 1.06 : 1;
  for (const side of [1, -1]) {
    const thighBone = side > 0 ? 7 : 9;
    const ringSides = legSides;
    const getLegBones = (point) =>
      point[1] > 0.64
        ? [0, thighBone, clampUnit((0.965 - point[1]) / 0.14)]
        : point[1] > 0.12
          ? [thighBone, thighBone + 1, smoothStep(0.575, 0.43, point[1])]
          : [thighBone + 1, side > 0 ? 11 : 12, smoothStep(0.12, 0.05, point[1])];
    const addLeg = (topY, bottomY, extraRadius, colorSlot, material) => {
      const isTrouser = material != bodyMaterial.skin && colorSlot != slots.legs;
      let heights = [topY];
      for (const y of legRingHeights) {
        if (y < topY - 0.012 && y > bottomY + 0.012) {
          heights.push(y);
        }
      }
      heights.push(bottomY);
      if (isLowDetail) {
        heights = heights.filter((unused, i) => i % 4 == 0 || i == heights.length - 1);
      }
      const kneeSection = (isFemale ? femaleLegProfile : maleLegProfile)(0.57).slice();
      const rings = heights.map((y, row) => {
        let [x, radiusX, radiusZ, z] = (isFemale ? femaleLegProfile : maleLegProfile)(y);
        const offset =
          extraRadius * (y > 0.9 ? 0.2 : 1) -
          (isTrouser && !isTucked && wear != 'skin' ? 0.016 * smoothStep(hemY - 0.03, hemY + 0.015, y) : 0);
        if (isTrouser && y < 0.57) {
          const hemSize = isTallShoe ? trouserHemSizes.tight : trouserHemSizes[legFit] || trouserHemSizes.reg;
          const hemBlend = (0.57 - y) / 0.525;
          const cuffPinch = legFit == 'sport' && y < 0.12 && !isTallShoe ? 0.016 : 0;
          radiusX =
            Math.max(
              radiusX + (legFit == 'slim' || legFit == 'tight' ? 0.003 : 0.006) - extraRadius,
              lerp(kneeSection[1], hemSize[0] - extraRadius, hemBlend),
            ) - cuffPinch;
          radiusZ =
            Math.max(
              radiusZ + (legFit == 'slim' || legFit == 'tight' ? 0.003 : 0.006) - extraRadius,
              lerp(kneeSection[2], hemSize[1] - extraRadius, hemBlend),
            ) - cuffPinch;
          z = lerp(z, lerp(kneeSection[3], -0.012, hemBlend), hemSize[2]);
        }
        return fitSkinRing(
          Array.from(
            {
              length: ringSides,
            },
            (unused, j) => {
              const angle = (j / ringSides) * 2 * Math.PI;
              const cosAngle = Math.cos(angle);
              const sinAngle = Math.sin(angle);
              let fold = 0;
              if (!isLowDetail && isTrouser) {
                fold =
                  0.0045 * gaussianBump(y - 0.5, 0.075) * Math.sin(y * 105 + angle * 2 * side + seed) * (1 - 0.5 * cosAngle) +
                  (extraRadius > -0.008
                    ? 0.0062 *
                      smoothStep(shortsBottomY ? 0 : 0.27, 0.1, y) *
                      (row % 2 ? 1 : -1) *
                      (0.55 + 0.45 * Math.sin(angle + row * 1.3 + seed))
                    : 0) +
                  0.003 * Math.sin(angle * 3 + y * 9 + seed) * smoothStep(0.95, 0.8, y);
                if (person.pantsMaterial == bodyMaterial.suit || wear == 'suit') {
                  fold += 0.004 * gaussianBump(sinAngle, 0.25) * (cosAngle > 0 ? 1 : 0.6);
                }
              }
              const girth = fatScale ** 0.6 * childScale;
              return [
                side * x + sinAngle * (radiusX * girth + offset + fold),
                y - (bottomY < 0.1 && row == heights.length - 1 && !isLowDetail && isTrouser ? 0.012 * Math.max(0, -cosAngle) : 0),
                z + cosAngle * (radiusZ * girth + offset + fold),
                1 + clampUnit(fold, -0.008, 0) * 30,
              ];
            },
          ),
        );
      });
      if (!isLowDetail && isTrouser) {
        rings.push(
          rings[rings.length - 1].map((point) => [
            side * 0.097 + (point[0] - side * 0.097) * 0.8,
            point[1] + 0.02,
            point[2] * 0.8 - 0.002,
            0.4,
          ]),
        );
      }
      builder.skin(rings, colorSlot, material, getLegBones, {
        ao: (point) => 1 - 0.42 * smoothStep(0.05, 0, point[0] * side) * smoothStep(0.5, 0.86, point[1]),
      });
    };
    const isBoot = person.shoe == 'boot' || person.shoe == 'high';
    if (skirt || person.shorts || (legFit == 'roll' && !isBoot)) {
      addLeg(
        legFit == 'roll' ? 0.3 : shortsBottomY || (skirt == 2 ? 0.6 : 0.76),
        isBoot ? 0.15 : person.shoe == 'heel' ? 0.085 : 0.06,
        skirt ? -0.004 : 0,
        person.legsc ? slots.legs : slots.skin,
        person.legsc ? bodyMaterial.tee : bodyMaterial.skin,
      );
    }
    if (!skirt) {
      addLeg(
        0.955,
        shortsBottomY || (isTallShoe ? 0.37 : legFit == 'roll' ? (isBoot ? 0.2 : 0.135) : 0.045),
        legLooseness + (shortsBottomY ? 0.014 : 0),
        person.pskin ? slots.skin : slots.pants,
        person.pskin ? bodyMaterial.skin : (person.pantsMaterial ?? bodyMaterial.denim),
      );
    }
    if (legFit == 'roll' && !isLowDetail && !skirt && !shortsBottomY) {
      const rollY = isBoot ? 0.2 : 0.135;
      const [x, radiusX, radiusZ, z] = (isFemale ? femaleLegProfile : maleLegProfile)(rollY);
      builder.skin(
        [
          [rollY - 0.002, 0.01],
          [rollY - 0.004, 0.018],
          [rollY + 0.036, 0.019],
          [rollY + 0.038, 0.008],
        ].map(([y, offset]) =>
          Array.from(
            {
              length: ringSides,
            },
            (unused, j) => {
              const angle = (j / ringSides) * 2 * Math.PI;
              return [side * x + Math.sin(angle) * (radiusX + offset), y, z + Math.cos(angle) * (radiusZ + offset)];
            },
          ),
        ),
        slots.pants,
        bodyMaterial.roll,
        getLegBones,
      );
    }
    addShoe(builder, side, person, isLowDetail);
  }
  addAccessories(builder, person, isLowDetail);
  return builder;
}

const handPoses = [
  {
    a: [
      [16, 26, 20],
      [20, 30, 22],
      [24, 34, 24],
      [30, 38, 26],
    ],
    thumb: [
      [0.02, 0.026],
      [0.027, 0.05],
      [0.03, 0.08],
      [0.026, 0.104],
    ],
  },
  {
    a: [
      [62, 88, 46],
      [66, 90, 48],
      [68, 92, 48],
      [70, 94, 48],
    ],
    thumb: [
      [0.02, 0.024],
      [0.034, 0.04],
      [0.05, 0.036],
      [0.058, 0.02],
    ],
  },
  {
    a: [
      [7, 15, 20],
      [5, 12, 24],
      [4, 14, 34],
      [5, 22, 46],
    ],
    thumb: [
      [0.022, 0.028],
      [0.032, 0.044],
      [0.04, 0.058],
      [0.04, 0.08],
    ],
  },
  {
    a: [
      [3, 5, 4],
      [60, 92, 50],
      [66, 94, 50],
      [70, 94, 48],
    ],
    thumb: [
      [0.02, 0.024],
      [0.034, 0.04],
      [0.05, 0.036],
      [0.056, 0.018],
    ],
  },
];

export const handOptionIds = {
  R0: 18,
  R1: 19,
  R2: 20,
  L0: 21,
  L1: 22,
  R3: 23,
};

/** кисть или варежка с пальцами в нужной позе */
function addHand(builder, side, person, isLowDetail) {
  const handBone = side > 0 ? 20 : 21;
  const bones = [handBone, handBone, 0];
  const colorSlot = person.glove ? bodyColorSlot.glove : bodyColorSlot.skin;
  const material = person.glove ? bodyMaterial.knit : bodyMaterial.skin;
  const x = side * 0.232;
  const handScale = (person.isFemale ? 0.86 : 0.97) * (person.glove ? 1.14 : 1);
  const previousOption = builder.optionId;
  if (isLowDetail && person[side > 0 ? 'leftHandPose' : 'rightHandPose'] == 1) {
    builder.skin(
      [
        makeSuperellipseRing(0.93, x, 0.007, 0.021, 0.026, 5),
        makeSuperellipseRing(0.86, x, 0.013, 0.018, 0.041, 5),
        makeSuperellipseRing(0.81, x - side * 0.014, 0.016, 0.026, 0.04, 5),
        makeSuperellipseRing(0.775, x - side * 0.026, 0.018, 0.02, 0.034, 5),
      ],
      colorSlot,
      material,
      bones,
      {
        capEnd: 1,
      },
    );
    return;
  }
  if (isLowDetail) {
    builder.skin(
      [
        makeSuperellipseRing(0.93, x, 0.007, 0.021, 0.026, 5),
        makeSuperellipseRing(0.86, x, 0.013, 0.017, 0.04, 5),
        makeSuperellipseRing(0.8, x - side * 0.004, 0.016, 0.013, 0.038, 5),
        makeSuperellipseRing(0.735, x - side * 0.03, 0.018, 0.008, 0.026, 5),
      ],
      colorSlot,
      material,
      bones,
      {
        capEnd: 1,
      },
    );
    return;
  }
  builder.skin(
    [
      makeSuperellipseRing(0.945, side * 0.231, 0.005, 0.0225 * handScale, 0.0265 * handScale, 10),
      makeSuperellipseRing(0.915, side * 0.231, 0.006, 0.0205 * handScale, 0.0265 * handScale, 10),
      makeSuperellipseRing(0.888, x, 0.01, 0.0205 * handScale, 0.032 * handScale, 10),
      makeSuperellipseRing(0.86, x, 0.014, 0.0185 * handScale, 0.0395 * handScale, 10),
      makeSuperellipseRing(0.835, x, 0.015, 0.016 * handScale, 0.042 * handScale, 10),
      makeSuperellipseRing(0.818, x - side * 0.001, 0.016, 0.0125 * handScale, 0.041 * handScale, 10),
    ],
    colorSlot,
    material,
    bones,
    {
      capEnd: 1,
    },
  );
  builder.blob(
    x - side * 0.012 * handScale,
    0.868,
    0.034 * handScale,
    0.0115 * handScale,
    0.027 * handScale,
    0.0165 * handScale,
    colorSlot,
    material,
    bones,
    7,
    4,
  );
  const addPosedHand = (poseIndex, option) => {
    builder.optionId = option;
    const pose = handPoses[poseIndex];
    [
      [0.0455, 0.073, 0.0092, 0.829],
      [0.0245, 0.081, 0.0095, 0.826],
      [0.004, 0.075, 0.0091, 0.828],
      [-0.015, 0.06, 0.008, 0.834],
    ].forEach(([z, fingerLength, radius, y], fingerIndex) => {
      const bends = pose.a[fingerIndex];
      const path = [[x, y + 0.012, z, radius * handScale]];
      let x2 = x;
      let y2 = y - 0.004;
      let angle = 0;
      path.push([x2, y2, z, radius * 1.04 * handScale]);
      [0.46, 0.3, 0.24].forEach((segmentShare, joint) => {
        angle += (bends[joint] * Math.PI) / 180;
        const steps = joint == 2 ? 1 : 2;
        for (let k = 1; k <= steps; k++) {
          x2 -= (side * Math.sin(angle) * fingerLength * segmentShare * handScale) / steps;
          y2 -= (Math.cos(angle) * fingerLength * segmentShare * handScale) / steps;
          path.push([
            x2,
            y2,
            z + (poseIndex == 0 ? ((0.012 - z) * 0.1 * (joint + 1)) / 3 : 0),
            radius * [0.97, 0.9, 0.74][joint] * handScale,
          ]);
        }
      });
      path.push([x2 - side * Math.sin(angle) * 0.004, y2 - Math.cos(angle) * 0.004, path[path.length - 1][2], radius * 0.4 * handScale]);
      builder.tube(path, colorSlot, material, bones, 6);
    });
    const thumb = pose.thumb;
    builder.tube(
      [
        [x - side * 0.004, 0.886, 0.026, 0.0105 * handScale],
        [x - side * thumb[0][0] * 0.7, 0.866, 0.022 + thumb[0][1], 0.0122 * handScale],
        [x - side * thumb[1][0], 0.846 - (poseIndex == 2 ? -0.004 : 0), 0.022 + thumb[1][1] * 0.9, 0.0108 * handScale],
        [
          x - side * thumb[2][0],
          poseIndex == 1 ? 0.822 : poseIndex == 3 ? 0.828 : poseIndex == 2 ? 0.842 : 0.822,
          poseIndex == 0 ? 0.066 : poseIndex == 2 ? 0.046 : thumb[2][1] + 0.012,
          0.0094 * handScale,
        ],
        [
          x - side * thumb[3][0],
          poseIndex == 1 ? 0.806 : poseIndex == 3 ? 0.812 : poseIndex == 2 ? 0.826 : 0.802,
          poseIndex == 0 ? 0.068 : poseIndex == 2 ? 0.03 : thumb[3][1],
          0.005 * handScale,
        ],
      ],
      colorSlot,
      material,
      bones,
      6,
    );
    builder.optionId = previousOption;
  };
  const sideLetter = side > 0 ? 'L' : 'R';
  if (person.opts) {
    addPosedHand(0, handOptionIds[sideLetter + 0]);
    addPosedHand(1, handOptionIds[sideLetter + 1]);
    if (side < 0) {
      addPosedHand(2, handOptionIds.R2);
      addPosedHand(3, handOptionIds.R3);
    }
  } else {
    addPosedHand(
      person[side > 0 ? 'leftHandPose' : 'rightHandPose'] ??
        (side < 0
          ? person.phone
            ? 2
            : person.stick || person.umbrella || person.rod || person.bag == 3 || person.dog
              ? 1
              : 0
          : person.cart || person.pram
            ? 1
            : 0),
      0,
    );
  }
}

const sleeveSections = [
  [0.112, 1.424, 0.034, 0.036, 1],
  [0.146, 1.429, 0.039, 0.047, 1],
  [0.173, 1.418, 0.0465, 0.055, 1],
  [0.193, 1.39, 0.0495, 0.0575],
  [0.205, 1.352, 0.049, 0.057],
  [0.211, 1.3, 0.0455, 0.053],
  [0.217, 1.245, 0.0425, 0.049],
  [0.221, 1.195, 0.041, 0.0465],
  [0.224, 1.155, 0.041, 0.0465],
  [0.226, 1.115, 0.0405, 0.0465],
  [0.228, 1.06, 0.038, 0.0435],
  [0.2295, 1.01, 0.0345, 0.0395],
  [0.2305, 0.965, 0.0305, 0.0345],
  [0.231, 0.925, 0.0275, 0.0315],
];

const trouserHemSizes = {
  wide: [0.084, 0.096, 1],
  reg: [0.06, 0.072, 0.8],
  slim: [0.047, 0.057, 0.25],
  tight: [0.043, 0.052, 0],
  sport: [0.06, 0.069, 0.7],
  roll: [0.054, 0.064, 0.6],
};

const legRingHeights = [0.955, 0.89, 0.83, 0.75, 0.66, 0.59, 0.54, 0.5, 0.455, 0.37, 0.29, 0.23, 0.18, 0.14, 0.105, 0.075, 0.045];

const maleLegProfile = makeSpline([
  [0.045, 0.097, 0.042, 0.052, -0.01],
  [0.1, 0.097, 0.0405, 0.0495, -0.01],
  [0.16, 0.097, 0.0425, 0.051, -0.012],
  [0.24, 0.097, 0.0505, 0.058, -0.017],
  [0.33, 0.0965, 0.0565, 0.065, -0.021],
  [0.4, 0.096, 0.057, 0.065, -0.018],
  [0.455, 0.095, 0.0555, 0.062, -0.009],
  [0.51, 0.095, 0.0595, 0.066, 0.001],
  [0.565, 0.094, 0.063, 0.07, 0.003],
  [0.65, 0.093, 0.072, 0.08, 0.004],
  [0.75, 0.091, 0.0815, 0.0905, 0.002],
  [0.84, 0.0885, 0.089, 0.1, -0.004],
  [0.9, 0.084, 0.09, 0.104, -0.008],
  [0.955, 0.077, 0.082, 0.1, -0.006],
]);

const femaleLegProfile = makeSpline([
  [0.045, 0.097, 0.036, 0.044, -0.01],
  [0.1, 0.097, 0.0345, 0.0425, -0.01],
  [0.16, 0.097, 0.0365, 0.045, -0.013],
  [0.24, 0.097, 0.0455, 0.0535, -0.019],
  [0.33, 0.0965, 0.053, 0.0615, -0.022],
  [0.4, 0.096, 0.053, 0.0605, -0.018],
  [0.455, 0.095, 0.0515, 0.0575, -0.008],
  [0.51, 0.095, 0.0555, 0.0615, 0.001],
  [0.565, 0.094, 0.0605, 0.068, 0.004],
  [0.65, 0.0925, 0.0725, 0.0805, 0.004],
  [0.75, 0.09, 0.0845, 0.0925, 0.001],
  [0.84, 0.0885, 0.0925, 0.104, -0.006],
  [0.9, 0.085, 0.093, 0.108, -0.012],
  [0.955, 0.078, 0.084, 0.102, -0.008],
]);

const shoeProfiles = {
  sneak: [
    [-0.084, 0.014, 0.05],
    [-0.078, 0.028, 0.068],
    [-0.052, 0.0365, 0.086],
    [-0.01, 0.038, 0.094],
    [0.035, 0.0395, 0.088],
    [0.07, 0.043, 0.07],
    [0.11, 0.0475, 0.052],
    [0.145, 0.0455, 0.043],
    [0.17, 0.036, 0.034],
    [0.184, 0.018, 0.02],
  ],
  shoe: [
    [-0.084, 0.013, 0.05],
    [-0.078, 0.026, 0.066],
    [-0.052, 0.034, 0.082],
    [-0.01, 0.035, 0.088],
    [0.035, 0.037, 0.08],
    [0.07, 0.041, 0.058],
    [0.112, 0.045, 0.043],
    [0.152, 0.0395, 0.034],
    [0.18, 0.0275, 0.027],
    [0.196, 0.011, 0.016],
  ],
};

/** обувь: кроссовки, туфли, каблуки, сапоги */
function addShoe(builder, side, person, isLowDetail) {
  const shoeKind = person.shoe || 'sneak';
  const bones = [side > 0 ? 11 : 12, side > 0 ? 11 : 12, 0];
  const footX = side * 0.098;
  const isBoot = shoeKind == 'boot' || shoeKind == 'high' || shoeKind == 'kir';
  const widthScale = (person.isFemale ? 0.9 : 1) * (person.kid ? 1.06 : 1);
  const lengthScale = person.isFemale ? 0.94 : person.kid ? 0.92 : 1;
  const profile = shoeProfiles[shoeKind == 'sneak' || isBoot ? 'sneak' : 'shoe'];
  const sections = isLowDetail ? [0, 2, 4, 6, 7, 9].map((i) => profile[i]) : profile;
  const soleHeight = shoeKind == 'heel' ? 0.007 : isBoot ? 0.026 : shoeKind == 'shoe' ? 0.014 : 0.024;
  const getHeelLift = (z) => (shoeKind == 'heel' ? 0.048 * smoothStep(0.085, -0.015, z) : 0);
  const getFootX = (z) => footX + side * 0.005 * smoothStep(0.03, 0.15, z);
  const sides = isLowDetail ? 6 : 9;
  const isSneaker = shoeKind == 'sneak';
  builder.skin(
    sections.map(([z, halfWidth, upperHeight]) =>
      Array.from(
        {
          length: sides,
        },
        (unused, j) => {
          const angle = (j / sides) * 2 * Math.PI;
          const sinAngle = Math.sin(angle);
          const upness = -Math.cos(angle);
          const exponent = upness < 0 ? 0.55 : 0.95;
          return [
            getFootX(z) + Math.sign(sinAngle) * Math.abs(sinAngle) ** exponent * halfWidth * widthScale,
            soleHeight - 0.003 + getHeelLift(z) + ((upperHeight + (isBoot ? 0.01 : 0)) * (1 + upness)) / 2,
            z * lengthScale,
            0.72 + 0.28 * smoothStep(0, 0.04, ((1 + upness) * upperHeight) / 2),
          ];
        },
      ),
    ),
    bodyColorSlot.shoes,
    isSneaker ? bodyMaterial.tee : bodyMaterial.leather,
    bones,
    {
      capStart: 1,
      capEnd: 1,
    },
  );
  const outline = sections.map(([z, halfWidth]) => [halfWidth * widthScale + 0.0025, z * (1 + 0.018) * lengthScale]);
  const soleLoop = [
    ...outline.map(([x, z]) => [x, z]),
    ...outline
      .slice()
      .reverse()
      .map(([x, z]) => [-x, z]),
  ];
  const makeSoleRing = (y, widthFactor) =>
    soleLoop.map(([x, z]) => [getFootX(z) + x * widthFactor, y + getHeelLift(z) * (shoeKind == 'heel' ? 1 : 0), z]);
  builder.skin(
    [makeSoleRing(0, 0.93), makeSoleRing(0.004, 1), makeSoleRing(soleHeight * 0.85, 1), makeSoleRing(soleHeight + 0.003, 0.93)],
    isSneaker ? bodyColorSlot.light : bodyColorSlot.dark,
    bodyMaterial.rubber,
    bones,
    {
      capStart: 1,
      ao: 0.85,
    },
  );
  if (shoeKind == 'heel') {
    builder.skin(
      [
        [0, 0.01],
        [0.03, 0.011],
        [0.056, 0.022],
      ].map(([y, radius]) => makeSuperellipseRing(y, footX, -0.056 + y * 0.12, radius, radius, isLowDetail ? 4 : 7)),
      bodyColorSlot.dark,
      bodyMaterial.gloss,
      bones,
      {
        capStart: 1,
      },
    );
  }
  if (isBoot) {
    const bootTopY =
      shoeKind == 'boot' ? (!person.skirt && !person.shorts && /reg|wide|sport/.test(person.legFit || 'reg') ? 0.13 : 0.23) : 0.42;
    const heights =
      bootTopY > 0.3
        ? [0.085, 0.12, 0.155, 0.2, 0.27, 0.34, 0.39, bootTopY]
        : bootTopY < 0.2
          ? [0.085, 0.11, bootTopY]
          : [0.085, 0.12, 0.155, 0.195, bootTopY];
    builder.skin(
      heights
        .map((y, i) => {
          const crease = isLowDetail ? 0 : 0.004 * smoothStep(0.3, 0.12, y) * (i % 2 ? 1 : -1);
          return makeSuperellipseRing(
            y,
            side * 0.097,
            -0.01 - 0.012 * gaussianBump(y - 0.34, 0.12),
            0.047 + 0.018 * smoothStep(0.12, 0.34, y) + crease,
            0.058 + 0.016 * smoothStep(0.12, 0.34, y) + crease,
            isLowDetail ? 6 : 11,
          );
        })
        .concat([
          makeSuperellipseRing(
            bootTopY + 0.001,
            side * 0.097,
            -0.012,
            0.05 + 0.012 * smoothStep(0.2, 0.4, bootTopY),
            0.058 + 0.01 * smoothStep(0.2, 0.4, bootTopY),
            isLowDetail ? 6 : 11,
          ),
          makeSuperellipseRing(bootTopY - 0.02, side * 0.097, -0.012, 0.044, 0.05, isLowDetail ? 6 : 11),
        ]),
      bodyColorSlot.shoes,
      bodyMaterial.leather,
      (point) => [side > 0 ? 8 : 10, side > 0 ? 11 : 12, smoothStep(0.17, 0.09, point[1])],
    );
  }
  if (!isLowDetail && (isSneaker || shoeKind == 'boot')) {
    for (let laceIndex = 0; laceIndex < 3; laceIndex++) {
      const z = 0.048 + laceIndex * 0.02;
      const y = soleHeight - 0.003 + [0.0835, 0.074, 0.0645][laceIndex] + (isBoot ? 0.009 : 0);
      builder.tube(
        [
          [footX - 0.019 * widthScale, y - 0.006, z, 0.0022],
          [footX + (laceIndex % 2 ? 0.004 : -0.004), y + 0.002, z + 0.002, 0.0026],
          [footX + 0.019 * widthScale, y - 0.006, z, 0.0022],
        ],
        isSneaker ? bodyColorSlot.light : bodyColorSlot.dark,
        bodyMaterial.plain,
        bones,
        3,
      );
    }
  }
}
