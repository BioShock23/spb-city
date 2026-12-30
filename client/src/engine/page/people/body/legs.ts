import { clampUnit, lerp } from '../../../shared/math/scalar.ts';
import { bodyColorSlot, bodyMaterial, gaussianBump, makeSpline, smoothStep } from '../mesh-builder.ts';
import type { BodyOptions, Outfit } from './outfit.ts';
import type { SkinMeshBuilder } from '../mesh-builder.ts';
import type { Flag } from '../../../shared/math/scalar.ts';
import type { TorsoSurface } from './torso-surface.ts';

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

/** запас ширины штанины над ногой */
const getLegLooseness = (skirt: Flag | undefined, legFit: string) =>
  skirt ? 0 : legFit == 'wide' ? 0.02 : legFit == 'slim' ? -0.003 : legFit == 'tight' ? -0.01 : legFit == 'sport' ? 0.007 : 0.005;

const getLegProfile = (isFemale: Flag | undefined) => (isFemale ? femaleLegProfile : maleLegProfile);

const isTallShoe = (person: BodyOptions) => person.shoe == 'high' || person.shoe == 'kir';

const isBootShoe = (person: BodyOptions) => person.shoe == 'boot' || person.shoe == 'high';

const getShortsBottomY = (person: BodyOptions) => (person.shorts ? 0.56 : 0);

const makeLegBones = (side: number) => {
  const thighBone = side > 0 ? 7 : 9;
  return (point: number[]) =>
    point[1] > 0.64
      ? [0, thighBone, clampUnit((0.965 - point[1]) / 0.14)]
      : point[1] > 0.12
        ? [thighBone, thighBone + 1, smoothStep(0.575, 0.43, point[1])]
        : [thighBone + 1, side > 0 ? 11 : 12, smoothStep(0.12, 0.05, point[1])];
};

/** высоты колец ноги между верхом и низом */
export const pickLegHeights = (topY: number, bottomY: number, isLowDetail: boolean) => {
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
  return heights;
};

/** сечение ноги на высоте; ниже колена штанина расходится или сужается по крою */
function getLegSection(person: BodyOptions, y: number, extraRadius: number, isTrouser: boolean, kneeSection: number[]) {
  const legFit = person.legFit || 'reg';
  let [x, radiusX, radiusZ, z] = getLegProfile(person.isFemale)(y);
  if (isTrouser && y < 0.57) {
    const hemSize = isTallShoe(person) ? trouserHemSizes.tight : trouserHemSizes[legFit] || trouserHemSizes.reg;
    const hemBlend = (0.57 - y) / 0.525;
    const cuffPinch = legFit == 'sport' && y < 0.12 && !isTallShoe(person) ? 0.016 : 0;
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
  return [x, radiusX, radiusZ, z];
}

/** складка штанины: колено, гармошка у щиколотки, стрелка на костюме */
function getTrouserFold(outfit: Outfit, side: number, y: number, row: number, angle: number, extraRadius: number) {
  const { person, wear, seed } = outfit;
  const shortsBottomY = getShortsBottomY(person);
  const cosAngle = Math.cos(angle);
  const sinAngle = Math.sin(angle);
  let fold =
    0.0045 * gaussianBump(y - 0.5, 0.075) * Math.sin(y * 105 + angle * 2 * side + seed) * (1 - 0.5 * cosAngle) +
    (extraRadius > -0.008
      ? 0.0062 * smoothStep(shortsBottomY ? 0 : 0.27, 0.1, y) * (row % 2 ? 1 : -1) * (0.55 + 0.45 * Math.sin(angle + row * 1.3 + seed))
      : 0) +
    0.003 * Math.sin(angle * 3 + y * 9 + seed) * smoothStep(0.95, 0.8, y);
  if (person.pantsMaterial == bodyMaterial.suit || wear == 'suit') {
    fold += 0.004 * gaussianBump(sinAngle, 0.25) * (cosAngle > 0 ? 1 : 0.6);
  }
  return fold;
}

function addLeg(builder: SkinMeshBuilder, outfit: Outfit, surface: TorsoSurface, side: number, topY: number, bottomY: number, extraRadius: number, colorSlot: number, material: number) {
  const { person, isLowDetail, isFemale, fatScale, wear, hemY, isTucked } = outfit;
  const { fitSkinRing } = surface;
  const ringSides = isLowDetail ? 6 : 12;
  const childScale = person.kid ? 1.06 : 1;
  const isTrouser = material != bodyMaterial.skin && colorSlot != bodyColorSlot.legs;
  const heights = pickLegHeights(topY, bottomY, isLowDetail);
  const kneeSection = getLegProfile(isFemale)(0.57).slice();
  const rings = heights.map((y, row) => {
    const [x, radiusX, radiusZ, z] = getLegSection(person, y, extraRadius, isTrouser, kneeSection);
    const offset =
      extraRadius * (y > 0.9 ? 0.2 : 1) - (isTrouser && !isTucked && wear != 'skin' ? 0.016 * smoothStep(hemY - 0.03, hemY + 0.015, y) : 0);
    return fitSkinRing(
      Array.from(
        {
          length: ringSides,
        },
        (unused, j) => {
          const angle = (j / ringSides) * 2 * Math.PI;
          const cosAngle = Math.cos(angle);
          const sinAngle = Math.sin(angle);
          const fold = !isLowDetail && isTrouser ? getTrouserFold(outfit, side, y, row, angle, extraRadius) : 0;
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
      rings[rings.length - 1].map((point: number[]) => [
        side * 0.097 + (point[0] - side * 0.097) * 0.8,
        point[1] + 0.02,
        point[2] * 0.8 - 0.002,
        0.4,
      ]),
    );
  }
  builder.skin(rings, colorSlot, material, makeLegBones(side), {
    ao: (point: number[]) => 1 - 0.42 * smoothStep(0.05, 0, point[0] * side) * smoothStep(0.5, 0.86, point[1]),
  });
}

/** подвёрнутый край джинсов */
function addRolledCuff(builder: SkinMeshBuilder, outfit: Outfit, side: number) {
  const { person, isLowDetail, isFemale } = outfit;
  const ringSides = isLowDetail ? 6 : 12;
  const rollY = isBootShoe(person) ? 0.2 : 0.135;
  const [x, radiusX, radiusZ, z] = getLegProfile(isFemale)(rollY);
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
    bodyColorSlot.pants,
    bodyMaterial.roll,
    makeLegBones(side),
  );
}

/** голая нога, чулок или штанина */
export function addLegs(builder: SkinMeshBuilder, outfit: Outfit, surface: TorsoSurface, side: number) {
  const { person, isLowDetail, skirt } = outfit;
  const legFit = person.legFit || 'reg';
  const legLooseness = getLegLooseness(skirt, legFit);
  const shortsBottomY = getShortsBottomY(person);
  const isBoot = isBootShoe(person);
  if (skirt || person.shorts || (legFit == 'roll' && !isBoot)) {
    addLeg(
      builder,
      outfit,
      surface,
      side,
      legFit == 'roll' ? 0.3 : shortsBottomY || (skirt == 2 ? 0.6 : 0.76),
      isBoot ? 0.15 : person.shoe == 'heel' ? 0.085 : 0.06,
      skirt ? -0.004 : 0,
      person.legsc ? bodyColorSlot.legs : bodyColorSlot.skin,
      person.legsc ? bodyMaterial.tee : bodyMaterial.skin,
    );
  }
  if (!skirt) {
    addLeg(
      builder,
      outfit,
      surface,
      side,
      0.955,
      shortsBottomY || (isTallShoe(person) ? 0.37 : legFit == 'roll' ? (isBoot ? 0.2 : 0.135) : 0.045),
      legLooseness + (shortsBottomY ? 0.014 : 0),
      person.pskin ? bodyColorSlot.skin : bodyColorSlot.pants,
      person.pskin ? bodyMaterial.skin : (person.pantsMaterial ?? bodyMaterial.denim),
    );
  }
  if (legFit == 'roll' && !isLowDetail && !skirt && !shortsBottomY) {
    addRolledCuff(builder, outfit, side);
  }
}
