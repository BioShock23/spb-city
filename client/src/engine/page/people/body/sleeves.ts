import { vectorLength } from '../../../shared/math/vector-length.ts';
import { clampUnit, lerp } from '../../../shared/math/scalar.ts';
import { bodyColorSlot, bodyMaterial, gaussianBump, smoothStep } from '../mesh-builder.ts';
import { getQuiltOffset } from './torso-surface.ts';
import type { BodyOptions, Outfit } from './outfit.ts';
import type { SkinMeshBuilder } from '../mesh-builder.ts';
import type { Flag } from '../../../shared/math/scalar.ts';

/** рукав по сечениям: x, y, полуширина, полуглубина, плечевое ли */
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

/** сечения рукава между двумя высотами, на нижнем краю добавлено промежуточное */
export const pickSleeveSections = (topY: number, bottomY: number) => {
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
  return sections;
};

const getArmScale = (person: BodyOptions) => (person.kid ? 0.84 : person.isFemale ? 0.83 : 0.98) * (person.fat! < 0 ? 1 + 0.2 * person.fat! : 1);

const getShoulderShift = (person: BodyOptions) => (person.kid ? -0.02 : person.isFemale ? -0.014 : -0.009);

/** кольца рукава: толщина ткани, складки у локтя и запястья */
function makeSleeveRings(outfit: Outfit, side: number, usedSections: number[][], bottomY: number, extraRadius: number, cuffFlare: number, isQuilted?: Flag) {
  const { person, isLowDetail, fatScale, wrinkliness, seed } = outfit;
  const armSides = isLowDetail ? 5 : 10;
  const armScale = getArmScale(person);
  const shoulderShift = getShoulderShift(person);
  return usedSections.map((section, i) => {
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
}

interface SleeveShape {
  /** подворот края внутрь, 0: края нет */
  cuffLift?: number;
  cuffFlare?: number;
  isQuilted?: Flag;
}

function addSleeve(builder: SkinMeshBuilder, outfit: Outfit, side: number, topY: number, bottomY: number, extraRadius: number, colorSlot: number, material: number, { cuffLift, cuffFlare = 0, isQuilted }: SleeveShape = {}) {
  const { person, isLowDetail } = outfit;
  const shoulderShift = getShoulderShift(person);
  const upperArmBone = side > 0 ? 3 : 5;
  const getArmBones = (point: number[]) =>
    point[1] > 1.24
      ? [1, upperArmBone, clampUnit(smoothStep(-0.1, 1.1, (Math.abs(point[0]) - shoulderShift - 0.145) / 0.06 + (1.43 - point[1]) / 0.1))]
      : point[1] > 1
        ? [upperArmBone, upperArmBone + 1, smoothStep(1.22, 1.08, point[1])]
        : [upperArmBone + 1, side > 0 ? 20 : 21, smoothStep(0.965, 0.89, point[1])];
  const sections = pickSleeveSections(topY, bottomY);
  let usedSections = sections;
  if (isLowDetail) {
    usedSections = sections.filter((unused, i) => i % 3 == 1 || i == 0 || i == sections.length - 1);
  }
  const rings = makeSleeveRings(outfit, side, usedSections, bottomY, extraRadius, cuffFlare, isQuilted);
  if (cuffLift !== 0) {
    const lastRing = rings[rings.length - 1];
    rings.push(
      lastRing.map((point: number[]) => [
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
    ao: (point: number[]) => 1 - 0.35 * gaussianBump(point[1] - 1.34, 0.08) * smoothStep(0.195, 0.155, Math.abs(point[0])),
  });
}

/** рукава или голая рука */
export function addSleeves(builder: SkinMeshBuilder, outfit: Outfit, side: number) {
  const { person, isLowDetail, isFemale, wear, thickness, topMaterial, topSlot, hasRibHem } = outfit;
  const sleeveLength = person.bare ? 0 : (person.sleeveLength ?? 2);
  const sleeveMaterial =
    wear == 'zip' || wear == 'suit' || wear == 'coat' ? bodyMaterial.plain : wear == 'shirt' ? bodyMaterial.tee : topMaterial;
  if (sleeveLength < 2) {
    addSleeve(builder, outfit, side, sleeveLength ? 1.33 : 1.6, 0.925, 0, bodyColorSlot.skin, bodyMaterial.skin, {
      cuffLift: 0,
    });
  }
  if (sleeveLength == 1) {
    addSleeve(builder, outfit, side, 1.6, 1.235, thickness + 0.001, topSlot, wear == 'shirt' ? bodyMaterial.tee : topMaterial, {
      cuffLift: 0.02,
      cuffFlare: wear == 'shirt' ? 0.002 : 0.007,
    });
  } else if (sleeveLength) {
    const hasCuff = hasRibHem || wear == 'puff';
    addSleeve(
      builder,
      outfit,
      side,
      1.6,
      hasCuff ? 0.965 : wear == 'suit' ? 0.945 : 0.925,
      thickness * (isFemale ? 0.5 : 0.6) + 0.003,
      topSlot,
      sleeveMaterial,
      {
        isQuilted: wear == 'puff',
      },
    );
    if (hasCuff && !isLowDetail) {
      addSleeve(builder, outfit, side, 0.985, 0.925, 0.0045, topSlot, bodyMaterial.rib);
    } else if (wear == 'suit' && !isLowDetail) {
      addSleeve(builder, outfit, side, 0.985, 0.928, 0.0035, bodyColorSlot.light, bodyMaterial.plain);
    } else if (wear == 'plaid' && !isLowDetail) {
      addSleeve(builder, outfit, side, 0.985, 0.925, 0.0065, topSlot, bodyMaterial.plaid);
    }
  }
}
