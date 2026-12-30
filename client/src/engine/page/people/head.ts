import { vectorLength } from '../../shared/math/vector-length.ts';
import { bodyColorSlot, bodyMaterial, gaussianBump, makeSpline, smoothStep } from './mesh-builder.ts';
import { clothThickness } from './body.ts';
import { clampUnit, lerp } from '../../shared/math/scalar.ts';
import type { BodyOptions } from './body/outfit.ts';
import type { BoneSource, SkinMeshBuilder, SkinOptions, SkinPoint } from './mesh-builder.ts';
import type { Vec3 } from '../../shared/math/vec3.ts';

export const hashNoise = (seed: number) => {
  const hashed = Math.sin(seed * 127.1 + 31.7) * 43758.5453;
  return hashed - Math.floor(hashed);
};

const headProfile = makeSpline([
  [1.556, 0.03, 0.052, 0.034],
  [1.568, 0.041, 0.0735, 0.042],
  [1.579, 0.0485, 0.0815, 0.047],
  [1.592, 0.0545, 0.084, 0.052],
  [1.608, 0.059, 0.082, 0.058],
  [1.622, 0.0618, 0.0845, 0.064],
  [1.645, 0.066, 0.0862, 0.076],
  [1.67, 0.0702, 0.0868, 0.086],
  [1.7, 0.0738, 0.088, 0.094],
  [1.717, 0.0752, 0.0915, 0.0965],
  [1.735, 0.0758, 0.0928, 0.0975],
  [1.757, 0.0742, 0.089, 0.0945],
  [1.778, 0.0675, 0.0785, 0.085],
  [1.797, 0.055, 0.0605, 0.068],
  [1.812, 0.0365, 0.0375, 0.045],
  [1.822, 0.015, 0.015, 0.019],
]);

const noseProfile = makeSpline([
  [1.645, 0],
  [1.65, 0.0095],
  [1.6555, 0.0178],
  [1.662, 0.0208],
  [1.669, 0.0178],
  [1.68, 0.0125],
  [1.694, 0.0078],
  [1.708, 0.004],
  [1.72, 0],
]);

export type FaceTrait =
  | 'w'
  | 'jawWidth'
  | 'chin'
  | 'noseProtrusion'
  | 'noseWidth'
  | 'noseHump'
  | 'cheekbones'
  | 'browRidge'
  | 'lips'
  | 'fullness'
  | 'age';

/** черты лица и зерно sd, из которого они выбраны */
export type FaceTraits = Record<FaceTrait | 'sd', number>;

const faceTraitKeys: FaceTrait[] = [
  'w',
  'jawWidth',
  'chin',
  'noseProtrusion',
  'noseWidth',
  'noseHump',
  'cheekbones',
  'browRidge',
  'lips',
  'fullness',
  'age',
];

const maleFacePresets = [
  [1, 1, 1, 1, 1, 0, 1, 1, 1, 0.35, 0.1],
  [0.965, 1.06, 1.15, 1.12, 1, 0.7, 0.7, 1.3, 0.8, 0, 0.35],
  [1.045, 1.1, 0.9, 0.92, 1.25, 0, 1.2, 1.1, 1.05, 0.8, 0.25],
  [0.975, 0.95, 0.95, 1.05, 0.9, 0.35, 1.35, 0.8, 0.9, 0.05, 0.2],
  [1.02, 1, 1.2, 1.15, 1.15, 0.9, 0.8, 1.5, 0.85, 0.3, 0.5],
  [1, 0.92, 0.85, 0.95, 1.05, 0, 0.9, 0.6, 1.15, 0.55, 0],
];

const femaleFacePresets = [
  [1.01, 0.9, 0.4, 0.7, 0.74, 0, 1, 0, 1.2, 0.6, 0],
  [0.975, 0.88, 0.6, 0.78, 0.72, 0.2, 1.3, 0, 1.1, 0.35, 0.1],
  [1.04, 0.92, 0.3, 0.68, 0.82, 0, 0.9, 0, 1.3, 0.9, 0.05],
  [0.99, 0.94, 0.6, 0.86, 0.8, 0.4, 1.2, 0.1, 1, 0.3, 0.3],
  [1.02, 0.88, 0.35, 0.63, 0.75, -0.4, 1.1, 0, 1.35, 0.7, 0],
];

/** черты лица человека из заготовки с разбросом */
export const makeFaceTraits = (person: BodyOptions) => {
  const presets = person.kid
    ? [[1.07, 0.93, -0.1, 0.42, 0.75, -0.9, 0.4, 0, 1.2, 1.7, 0]]
    : person.isFemale
      ? femaleFacePresets
      : maleFacePresets;
  const seed =
    person.seed ?? [...Object.values(person).join()].reduce((hashSum, character) => (hashSum * 31 + character.charCodeAt(0)) % 9973, 7) / 9973;
  const preset =
    presets[person.facePreset !== undefined ? person.facePreset % presets.length : Math.floor(hashNoise(seed * 91) * presets.length)];
  const face = {
    sd: seed,
  } as FaceTraits;
  faceTraitKeys.forEach((trait, i) => (face[trait] = preset[i] + (i < 2 ? 0.02 : 0.12) * (hashNoise(seed * 37 + i) - 0.5)));
  if (person.old) {
    face.age = 1;
  }
  face.fullness += 0.7 * (person.fat || 0);
  face.w *= 1 + 0.035 * (person.fat || 0);
  return face;
};

export const headRingHeights = [
  1.557, 1.568, 1.579, 1.591, 1.601, 1.6105, 1.6185, 1.6255, 1.632, 1.64, 1.6475, 1.653, 1.659, 1.666, 1.675, 1.686, 1.6935, 1.7, 1.707,
  1.7155, 1.725, 1.74, 1.76, 1.783, 1.803, 1.816,
];

export const headRingHeightsCoarse = [1.56, 1.59, 1.625, 1.66, 1.7, 1.74, 1.78, 1.81];

export const getHeadAngle = (index: number, count: number) => {
  const angle = (index / count) * 2 * Math.PI;
  return angle - 0.66 * Math.sin(angle);
};

/** точка поверхности головы по высоте и углу */
export const getHeadSurfacePoint = (y: number, angle: number, face: FaceTraits, hasFeatures = 1) => {
  const sinAngle = Math.sin(angle);
  const cosAngle = Math.cos(angle);
  const jawWeight = smoothStep(1.665, 1.59, y);
  const [halfWidth, frontDepth, backDepth] = headProfile(y);
  const x =
    Math.sign(sinAngle) *
    Math.abs(sinAngle) ** 0.92 *
    halfWidth *
    face.w *
    lerp(1, face.jawWidth, jawWeight) *
    (1 + face.fullness * 0.07 * gaussianBump(y - 1.622, 0.03));
  let z = cosAngle > 0 ? frontDepth * cosAngle ** 0.78 : -backDepth * (-cosAngle) ** 0.92;
  if (cosAngle > 0.2 && hasFeatures && y < 1.75) {
    const absX = Math.abs(x);
    z +=
      0.0038 * face.cheekbones * gaussianBump(y - 1.673, 0.013) * gaussianBump(absX - 0.05, 0.014) -
      0.0038 * (1 - face.fullness) * gaussianBump(y - 1.634, 0.017) * gaussianBump(absX - 0.051, 0.013) +
      0.0028 * face.browRidge * gaussianBump(y - 1.7165, 0.0065) * gaussianBump(absX - 0.027, 0.02) +
      0.005 * face.chin * gaussianBump(absX, 0.017) * gaussianBump(y - 1.592, 0.0115) -
      0.0024 * gaussianBump(absX, 0.03) * gaussianBump(y - 1.6085, 0.0055) -
      0.0088 * gaussianBump(absX - 0.03, 0.0145) * gaussianBump(y - 1.7005, 0.0095) -
      0.0032 * gaussianBump(absX - 0.0155, 0.007) * gaussianBump(y - 1.703, 0.01) +
      0.0046 * gaussianBump(absX - 0.0315, 0.0105) * gaussianBump(y - 1.6985, 0.0078) +
      face.lips * 0.0036 * gaussianBump(absX, 0.0185) * (gaussianBump(y - 1.6318, 0.0042) * 0.85 + gaussianBump(y - 1.6188, 0.005)) -
      0.0022 * gaussianBump(y - 1.6257, 0.0022) * gaussianBump(absX, 0.022) +
      face.noseProtrusion * noseProfile(y)[0] * gaussianBump(absX, y < 1.668 ? 0.0098 : 0.0074) +
      0.0085 * face.noseWidth * gaussianBump(absX - 0.0125, 0.0052) * gaussianBump(y - 1.6555, 0.0065) +
      face.noseHump * 0.0032 * gaussianBump(y - 1.687, 0.011) * gaussianBump(absX, 0.0085);
  }
  return [x, y + (0.036 * smoothStep(1.62, 1.56, y) * (1 - cosAngle)) / 2, z + 0.004];
};

export const headOcclusion = (point: number[]) => {
  const absX = Math.abs(point[0]);
  const y = point[1];
  const isFront = point[2] > 0.04 ? 1 : 0;
  return (
    (0.58 + 0.42 * smoothStep(1.563, 1.592, y)) *
    (1 -
      isFront *
        (0.3 * gaussianBump(absX - 0.021, 0.014) * gaussianBump(y - 1.7055, 0.009) +
          0.16 * gaussianBump(absX - 0.0175, 0.006) * gaussianBump(y - 1.661, 0.012) +
          0.18 * gaussianBump(absX, 0.02) * gaussianBump(y - 1.609, 0.006) +
          0.2 * gaussianBump(absX, 0.013) * gaussianBump(y - 1.6455, 0.005)))
  );
};

export const torsoBone = [1, 1, 0];

export const headBone = [2, 2, 0];

export const longHairBone = (point: number[]) => [1, 2, smoothStep(1.47, 1.57, point[1])];

const offsetHeadPoint = (face: FaceTraits, y: number, angle: number, offset: number): Vec3 => {
  y = Math.min(y, 1.822);
  const surface = getHeadSurfacePoint(clampUnit(y, 1.6, 1.822), angle, face, 0);
  const normal = [surface[0], (Math.max(y, 1.62) - 1.7) * 0.9, surface[2]];
  const magnitude = vectorLength(normal[0], normal[1], normal[2]) || 1;
  return [
    surface[0] + (normal[0] / magnitude) * offset,
    y + (normal[1] / magnitude) * offset,
    surface[2] + (normal[2] / magnitude) * offset,
  ];
};

export interface HairShellOptions {
  /** высота линии роста по углу в градусах от лица */
  hairlineAt: (degrees: number, angle: number) => number;
  /** толщина оболочки, t от макушки 0 до линии роста 1 */
  thicknessAt: (degrees: number, t: number, angle: number, y: number) => number;
  sides?: number;
  /** число рядов */
  r?: number;
  ao?: SkinOptions['ao'];
  top?: number;
  reshape?: (point: SkinPoint, y: number, angle: number, degrees: number) => SkinPoint;
  shadeAt?: ((degrees: number, t: number, angle: number) => number) | 0;
  bone?: BoneSource;
}

/** оболочка волос на черепе от макушки до линии роста */
export function addHairShell(
  builder: SkinMeshBuilder,
  face: FaceTraits,
  colorSlot: number,
  material: number,
  { hairlineAt, thicknessAt, sides = 22, r: rows = 7, ao: occlusion = 1, top: crownY = 1.823, reshape, shadeAt, bone = headBone }: HairShellOptions,
) {
  const rings = [];
  for (let j = 0; j <= rows; j++) {
    const t = j / rows;
    rings.push(
      Array.from(
        {
          length: sides,
        },
        (unused, k) => {
          const angle = getHeadAngle(k, sides);
          const degrees = (Math.min(angle, 2 * Math.PI - angle) * 180) / Math.PI;
          const hairlineY = hairlineAt(degrees, angle);
          const y =
            t < 0.35
              ? crownY - (crownY - hairlineY) * 0.3 * (t / 0.35) ** 1.9
              : crownY - (crownY - hairlineY) * (0.3 + (0.7 * (t - 0.35)) / 0.65);
          let point: SkinPoint = offsetHeadPoint(
            face,
            y,
            angle,
            thicknessAt(degrees, t, angle, y) + Math.max(0, crownY - 1.823) * smoothStep(0.7, 0.2, t),
          );
          if (reshape && y < 1.66) {
            point = reshape(point, y, angle, degrees);
          }
          if (shadeAt) {
            point[3] = shadeAt(degrees, t, angle);
          }
          return point;
        },
      ),
    );
  }
  return builder.skin(rings, colorSlot, material, bone, {
    capStart: 1,
    ao: occlusion,
  });
}

export const makeProfile = (keys: number[][]) => {
  const spline = makeSpline(keys);
  return (x: number) => spline(x)[0];
};

export const shortHairlineHeight = makeProfile([
  [0, 1.766],
  [22, 1.768],
  [36, 1.764],
  [50, 1.742],
  [60, 1.712],
  [70, 1.694],
  [80, 1.69],
  [86, 1.712],
  [96, 1.727],
  [112, 1.722],
  [126, 1.67],
  [145, 1.625],
  [180, 1.612],
]);

/** одна прядь волос полоской по пути */
function addHairStrand(builder: SkinMeshBuilder, path: number[][], bone: BoneSource = headBone, occlusion = 1) {
  const nodeCount = path.length;
  const sections = path.map((node: number[], i: number) => {
    const previous = path[Math.max(0, i - 1)];
    const next = path[Math.min(nodeCount - 1, i + 1)];
    const tangent = [next[0] - previous[0], next[1] - previous[1], next[2] - previous[2]];
    let outward = [node[0], (node[1] - 1.7) * 0.7, node[2]];
    let magnitude = vectorLength(...(outward as Vec3)) || 1;
    outward = outward.map((component) => component / magnitude);
    let side = [
      tangent[1] * outward[2] - tangent[2] * outward[1],
      tangent[2] * outward[0] - tangent[0] * outward[2],
      tangent[0] * outward[1] - tangent[1] * outward[0],
    ];
    magnitude = vectorLength(...(side as Vec3)) || 1;
    side = side.map((component) => (component / magnitude) * node[3]);
    const thickness = node[4] ?? node[3] * 0.5;
    return [
      [node[0] - side[0], node[1] - side[1], node[2] - side[2], 0.72],
      [node[0] + outward[0] * thickness, node[1] + outward[1] * thickness, node[2] + outward[2] * thickness, 1],
      [node[0] + side[0], node[1] + side[1], node[2] + side[2], 0.72],
    ];
  });
  builder.skin(sections, bodyColorSlot.hair, bodyMaterial.hair, bone, {
    open: 1,
    ao: occlusion,
  });
}

const makeStrandPath = (face: FaceTraits, nodes: number[][], strandWidth: number, thicknessRatio = 0.4) => {
  const nodeCount = nodes.length;
  return nodes.map(([degrees, y, offset], i) => {
    const t = i / (nodeCount - 1);
    return [
      ...offsetHeadPoint(face, y, (degrees * Math.PI) / 180, offset),
      strandWidth * (i ? 1 - 0.85 * t * t : 0.6),
      strandWidth * thicknessRatio * (1 - t * 0.8),
    ];
  });
};

/** причёска человека по стилю */
export function addHair(builder: SkinMeshBuilder, person: BodyOptions, isLowDetail: boolean, face: FaceTraits) {
  const style = person.style || (person.isFemale ? (person.long ? 'long' : 'bob') : 'short');
  const sides = isLowDetail ? 10 : 30;
  const colorSlot = bodyColorSlot.hair;
  const material = bodyMaterial.hair;
  const seed = face.sd * 40;
  const randomAt = (salt: number) => hashNoise(seed + salt);
  const clumpNoise = (angle: number, t: number) => Math.abs(Math.sin(angle * 4.5 + seed + t * 2));
  const waveNoise = (angle: number, t: number) => 0.0035 * Math.sin(angle * 7 + t * 5 + seed) + 0.003 * Math.sin(angle * 12 - t * 8);
  const hairlineJag = isLowDetail ? (angle: number) => 0 : (angle: number) => 0.0045 * Math.sin(angle * 19 + seed) + 0.003 * Math.sin(angle * 31);
  const strandShade = isLowDetail ? 0 : (degrees: number, t: number, angle: number) => 0.72 + 0.28 * clumpNoise(angle, t);
  if (style == 'bald') {
    addHairShell(builder, face, colorSlot, material, {
      sides: isLowDetail ? 10 : 24,
      r: 3,
      top: 1.755,
      hairlineAt: (degrees: number) => Math.min(shortHairlineHeight(degrees), 1.75),
      thicknessAt: (degrees: number, t: number) => (degrees < 66 ? -0.006 : 0.007 * (1 - t * 0.75) * smoothStep(66, 84, degrees)),
    });
    return;
  }
  const volume = {
    short: 0.013,
    side: 0.021,
    top: 0.03,
    bun: 0.009,
    curly: 0.028,
    crop: 0.006,
    part: 0.022,
  }[style as string as 'short'];
  if (volume) {
    const foreheadLift = 0.012 * (face.age > 0.45 ? 1 : 0.3);
    addHairShell(builder, face, colorSlot, material, {
      sides,
      r: isLowDetail ? 4 : 8,
      hairlineAt: (degrees: number, angle: number) =>
        shortHairlineHeight(degrees) +
        hairlineJag(angle) * (degrees < 70 || degrees > 125 ? 1 : 0.4) +
        foreheadLift * gaussianBump(degrees - 38, 14),
      shadeAt: strandShade,
      thicknessAt: (degrees: number, t: number, angle: number) => {
        const topWeight = 1 - smoothStep(0.38, 0.8, t);
        const frontWeight = 1 - smoothStep(30, 85, degrees);
        let thickness =
          lerp(style == 'crop' ? 0.0045 : 0.0085, volume, topWeight) +
          (0.003 + 0.005 * topWeight) * (clumpNoise(angle, t) - 0.6) * (volume > 0.01 ? 1 : 0);
        if (style == 'top') {
          thickness += 0.016 * frontWeight * topWeight;
        }
        if (style == 'side') {
          thickness += 0.008 * Math.sin(angle + 0.8) * topWeight;
        }
        if (style == 'part') {
          thickness += 0.006 * frontWeight;
        }
        if (style == 'curly') {
          thickness += 0.01 * Math.sin(angle * 6 + t * 9 + seed) * Math.sin(t * 13 + angle * 3) + 0.004;
        }
        return t > 0.99 ? 0.0008 : thickness;
      },
    });
    if (isLowDetail) {
      return;
    }
    if (style == 'short') {
      for (let i = 0; i < 11; i++) {
        const degrees = (i - 5) * 7.5 + randomAt(i) * 4;
        addHairStrand(
          builder,
          makeStrandPath(
            face,
            [
              [degrees * 0.8, 1.803, 0.012],
              [degrees * 0.95, 1.786, 0.013 + 0.004 * randomAt(i + 9)],
              [degrees + 3 * (randomAt(i + 3) - 0.5), 1.768 - 0.004 * randomAt(i), 0.009],
            ],
            0.0085 + 0.003 * randomAt(i + 5),
          ),
        );
      }
    }
    if (style == 'side') {
      for (let i = 0; i < 9; i++) {
        const degrees = -34 + i * 8.5;
        addHairStrand(
          builder,
          makeStrandPath(
            face,
            [
              [34 - i * 3, 1.803 - 0.001 * i, 0.018],
              [degrees * 0.5 + 16, 1.795, 0.024],
              [degrees, 1.782 - 0.004 * randomAt(i), 0.021],
              [degrees - 9, 1.765 - 0.007 * randomAt(i + 2), 0.01],
            ],
            0.011,
          ),
        );
      }
    }
    if (style == 'top') {
      for (let i = 0; i < 9; i++) {
        const degrees = (i - 4) * 8.5;
        addHairStrand(
          builder,
          makeStrandPath(
            face,
            [
              [degrees, 1.766, 0.004],
              [degrees * 0.95, 1.776, 0.026 + 0.006 * randomAt(i)],
              [degrees * 0.7, 1.796, 0.036],
              [degrees * 0.4, 1.812, 0.03],
            ],
            0.01,
          ),
        );
      }
    }
    if (style == 'part') {
      for (let i = 0; i < 12; i++) {
        const side = i % 2 ? 1 : -1;
        const pair = i >> 1;
        const degrees = side * (8 + pair * 10);
        addHairStrand(
          builder,
          makeStrandPath(
            face,
            [
              [side * 3, 1.812 - 0.003 * pair, 0.018],
              [degrees * 0.7, 1.796, 0.025],
              [degrees * 1.05, 1.765 - 0.004 * pair, 0.021],
              [degrees * 1.12 + side * 4, 1.722 - 0.006 * randomAt(i), 0.01],
            ],
            0.0125,
          ),
        );
      }
    }
    if (style == 'curly') {
      for (let i = 0; i < 14; i++) {
        const degrees = (i - 6.5) * 11;
        const y = 1.772 + 0.02 * randomAt(i);
        builder.blob(
          ...offsetHeadPoint(face, y, (degrees * Math.PI) / 180, 0.018),
          0.013,
          0.012,
          0.013,
          colorSlot,
          material,
          headBone,
          5,
          3,
          0.8 + 0.2 * randomAt(i),
        );
      }
    }
    if (style == 'bun') {
      builder.blob(0, 1.802, -0.09, 0.03, 0.027, 0.028, colorSlot, material, headBone, 9, 5);
    }
    if (style != 'crop') {
      for (const side of [-1, 1]) {
        for (let i = 0; i < 2; i++) {
          addHairStrand(
            builder,
            makeStrandPath(
              face,
              [
                [side * (76 + i * 7), 1.73, 0.008],
                [side * (77 + i * 6), 1.707, 0.007],
                [side * (76 + i * 5), 1.687 - 0.004 * i, 0.002],
              ],
              0.006,
            ),
          );
        }
      }
    }
    return;
  }
  if (style == 'tail' || style == 'knot' || style == 'braid') {
    const tiedHairline = makeProfile([
      [0, 1.776],
      [30, 1.768],
      [52, 1.738],
      [66, 1.705],
      [78, 1.7],
      [92, 1.722],
      [108, 1.71],
      [125, 1.66],
      [180, 1.615],
    ]);
    addHairShell(builder, face, colorSlot, material, {
      sides,
      r: isLowDetail ? 4 : 8,
      shadeAt: strandShade,
      hairlineAt: (degrees: number, angle: number) => tiedHairline(degrees) + hairlineJag(angle) * 0.6,
      thicknessAt: (degrees: number, t: number, angle: number) =>
        t > 0.99 ? 0.0008 : 0.011 + 0.0035 * clumpNoise(angle, t) + 0.004 * smoothStep(100, 170, degrees) * (1 - t),
    });
    if (!isLowDetail) {
      for (const side of [-1, 1]) {
        addHairStrand(builder, [
          [...offsetHeadPoint(face, 1.765, side * 0.75, 0.006), 0.004],
          [side * 0.068, 1.72, 0.046, 0.004],
          [side * 0.07, 1.67, 0.043, 0.003],
          [side * 0.064, 1.628, 0.047, 0.0008],
        ]);
      }
    }
    if (style == 'knot') {
      builder.blob(0, 1.79, -0.103, 0.04, 0.036, 0.034, colorSlot, material, headBone, isLowDetail ? 5 : 10, isLowDetail ? 3 : 6);
      if (!isLowDetail) {
        for (let i = 0; i < 5; i++) {
          const angle = i * 1.25;
          addHairStrand(builder, [
            [Math.cos(angle) * 0.036, 1.79 + Math.sin(angle) * 0.03, -0.115, 0.012, 0.008],
            [Math.cos(angle + 0.8) * 0.03, 1.79 + Math.sin(angle + 0.8) * 0.026, -0.134, 0.012, 0.006],
            [Math.cos(angle + 1.9) * 0.012, 1.79 + Math.sin(angle + 1.9) * 0.01, -0.139, 0.008, 0.003],
          ]);
        }
      }
    } else {
      builder.blob(
        0,
        1.752,
        -0.104,
        0.016,
        0.014,
        0.014,
        isLowDetail ? colorSlot : bodyColorSlot.dark,
        isLowDetail ? material : bodyMaterial.tee,
        headBone,
        isLowDetail ? 4 : 7,
        3,
      );
      const isBraid = style == 'braid';
      const tailNodes = [
        [1.752, -0.115, 0.017],
        [1.74, -0.142, 0.026],
        [1.69, -0.158, 0.029],
        [1.62, -0.158, 0.027],
        [1.55, -0.156, 0.024],
        [1.48, -0.158, 0.018],
        [1.43, -0.158, 0.005],
      ];
      if (isBraid && !isLowDetail) {
        for (let i = 0; i < 9; i++) {
          builder.blob(
            (i % 2 ? 1 : -1) * 0.009,
            1.735 - i * 0.037,
            -0.146 - 0.003 * Math.min(i, 4),
            0.019 - 0.0009 * i,
            0.026,
            0.017,
            colorSlot,
            material,
            longHairBone,
            6,
            4,
          );
        }
      } else {
        builder.skin(
          tailNodes.map(([y, z, radius], i) =>
            Array.from(
              {
                length: isLowDetail ? 4 : 10,
              },
              (unused, k) => {
                const angle = (k / (isLowDetail ? 4 : 10)) * 2 * Math.PI;
                const ringRadius = radius * (isLowDetail ? 1 : 1 + 0.12 * Math.sin(angle * 4 + i * 0.7) + 0.05 * Math.sin(angle * 3 - i));
                return [
                  Math.sin(angle) * ringRadius * 1.1,
                  y,
                  z + Math.cos(angle) * ringRadius * 0.8,
                  0.8 + 0.2 * Math.sin(angle * 4 + i * 0.7),
                ];
              },
            ),
          ),
          colorSlot,
          material,
          longHairBone,
          {
            capStart: 1,
            capEnd: 1,
          },
        );
      }
    }
    return;
  }
  addFallingHair(builder, person, isLowDetail, face, {
    sides,
    hairlineJag,
    clumpNoise,
    shadeAt: strandShade,
    randomAt,
    top: 1.823,
    thickness: 0.018,
  });
}

interface FallingHairOptions {
  sides: number;
  clumpNoise: (angle: number, t: number) => number;
  shadeAt: HairShellOptions['shadeAt'];
  randomAt: (salt: number) => number;
  top: number;
  thickness: number;
  hairlineJag?: (angle: number) => number;
}

/** каре или длинные волосы с чёлкой и прядями */
export function addFallingHair(
  builder: SkinMeshBuilder,
  person: BodyOptions,
  isLowDetail: boolean,
  face: FaceTraits,
  { sides, clumpNoise, shadeAt: strandShade, randomAt, top: crownY, thickness }: FallingHairOptions,
) {
  const isLong = (person.style || (person.long ? 'long' : 'bob')) == 'long';
  const backBottomY = isLong ? (person.goth ? 1.27 : 1.355) : 1.562;
  const sideBottomY = isLong ? 1.478 : 1.568;
  const hasBangs = person.bangs;
  const isUnderHat = crownY < 1.8;
  const clothThickness2 = clothThickness[person.wear || 'zip'];
  const hairlineProfile = makeProfile([
    [0, 1.784],
    [12, 1.779],
    [30, 1.757],
    [44, 1.728],
    [56, 1.692],
    [66, isLong ? 1.6 : 1.63],
    [75, sideBottomY + 0.02],
    [86, sideBottomY],
    [104, sideBottomY],
    [122, isLong ? 1.42 : 1.562],
    [140, backBottomY + 0.01],
    [180, backBottomY],
  ]);
  addHairShell(builder, face, bodyColorSlot.hair, bodyMaterial.hair, {
    sides,
    r: isLowDetail ? 5 : 12,
    top: crownY,
    shadeAt: strandShade,
    bone: isLong ? longHairBone : headBone,
    hairlineAt: (degrees: number, angle: number) =>
      Math.min(hairlineProfile(degrees), isUnderHat ? 1.765 : 9) +
      (isLowDetail
        ? 0
        : smoothStep(50, 75, degrees) * (isLong ? 0.016 : 0.005) * Math.sin(angle * 9 + sides) +
          (degrees < 50 ? 0.002 * Math.sin(angle * 21) : 0)),
    thicknessAt: (degrees: number, t: number, angle, y) =>
      (isUnderHat && t < 0.45 ? 0.002 : thickness) +
      (isLowDetail ? 0 : 0.0045 * (clumpNoise(angle, t) - 0.4)) +
      (isLong ? 0 : 0.007 * smoothStep(0.5, 0.8, t)) -
      (degrees < 50 && t > 0.98 ? 0.013 : 0),
    reshape: (point, y: number, angle: number, degrees) => {
      const cosAngle = Math.cos(angle);
      const sinAngle = Math.sin(angle);
      const fallBlend = smoothStep(1.665, 1.55, y);
      const shoulderBlend = smoothStep(1.6, 1.47, y);
      const wave = 1 + (isLowDetail ? 0 : 0.045 * Math.sin(angle * 8 + y * 7));
      const x = sinAngle * lerp(0.09, 0.105, shoulderBlend) * wave;
      const z = cosAngle > 0 ? cosAngle * 0.045 : cosAngle * lerp(0.09, 0.146 + clothThickness2 * 1.3, shoulderBlend) * wave;
      const pinch = isLong ? 0 : smoothStep(1.6, 1.56, y) * 0.1;
      return [lerp(point[0], x, fallBlend) * (1 - pinch), point[1], lerp(point[2], z + 0.002, fallBlend) * (1 - pinch)];
    },
  });
  if (!isLowDetail) {
    if (hasBangs) {
      for (let i = 0; i < 11; i++) {
        const degrees = (i - 5) * 8.5;
        addHairStrand(
          builder,
          makeStrandPath(
            face,
            [
              [degrees * 0.35, 1.812, 0.018],
              [degrees * 0.8, 1.785, 0.022],
              [degrees + 2 * (randomAt(i) - 0.5), 1.752, 0.013],
              [degrees + 5 * (randomAt(i) - 0.5), 1.727 - 0.006 * randomAt(i + 4), 0.005],
            ],
            0.0145,
          ),
        );
      }
    } else {
      for (const side of [-1, 1]) {
        for (let i = 0; i < (isUnderHat ? 2 : 4); i++) {
          addHairStrand(builder, [
            [
              ...offsetHeadPoint(
                face,
                isUnderHat ? 1.728 : 1.812 - 0.004 * i,
                side * (isUnderHat ? 0.55 + 0.1 * i : 0.1 + 0.13 * i),
                isUnderHat ? 0.002 : 0.017,
              ),
              0.01,
              0.004,
            ],
            [
              ...offsetHeadPoint(face, isUnderHat ? 1.715 : 1.755 - 0.004 * i, side * (0.62 + 0.12 * i), isUnderHat ? 0.005 : 0.017),
              0.011,
              0.005,
            ],
            [side * (0.076 + 0.002 * i), 1.7, 0.04 - 0.01 * i, 0.011, 0.005],
            [side * (0.078 + 0.002 * i), 1.63, 0.036 - 0.01 * i, 0.01, 0.004],
            [side * (0.07 + 0.004 * i), isLong ? 1.545 : 1.572, 0.038 - 0.01 * i, 0.002],
          ]);
        }
      }
    }
    if (isLong) {
      for (const side of [-1, 1]) {
        for (let i = 0; i < 2; i++) {
          addHairStrand(
            builder,
            [
              [side * (0.078 - 0.008 * i), 1.62, 0.028, 0.014, 0.007],
              [side * (0.082 - 0.006 * i), 1.55, 0.04, 0.017, 0.008],
              [side * (0.092 - 0.006 * i), 1.492, 0.066 + clothThickness2 * 0.6, 0.018, 0.008],
              [side * (0.094 - 0.016 * i), 1.44, 0.104 + clothThickness2, 0.017, 0.007],
              [side * (0.09 - 0.016 * i), 1.38, 0.124 + clothThickness2, 0.013, 0.005],
              [side * (0.082 - 0.012 * i), 1.335 - 0.02 * i, 0.132 + clothThickness2, 0.002, 0.001],
            ],
            longHairBone,
          );
        }
      }
    }
  }
}

/** борода или щетина на подбородке */
export function addBeard(builder: SkinMeshBuilder, person: BodyOptions, isLowDetail: boolean, face: FaceTraits) {
  const beardKind = person.beard;
  if (isLowDetail) {
    return builder.blob(0, 1.6, 0.05, 0.05, 0.045, 0.05, bodyColorSlot.hair, bodyMaterial.hair, headBone, 7, 3);
  }
  const rings = [];
  const columnCount = 17;
  for (const [y, thickness] of beardKind == 2
    ? [
        [1.528, 0.016],
        [1.545, 0.024],
        [1.56, 0.024],
        [1.578, 0.018],
        [1.598, 0.013],
        [1.62, 0.0095],
        [1.645, 0.0065],
        [1.668, 0.004],
        [1.69, 0.0012],
      ]
    : [
        [1.56, 0.004],
        [1.572, 0.0065],
        [1.59, 0.007],
        [1.615, 0.0055],
        [1.645, 0.0042],
        [1.668, 0.0028],
        [1.69, 0.0008],
      ]) {
    const ring = [];
    for (let i = 0; i < columnCount; i++) {
      const angle = (i / (columnCount - 1) - 0.5) * 2 * 1.36;
      const absAngle = Math.abs(angle);
      const point = getHeadSurfacePoint(Math.max(y, 1.563), angle, face, 0);
      const radius = vectorLength(point[0], point[2]);
      const noise = Math.sin(angle * 17 + y * 60);
      if (y > 1.68) {
        point[1] += 0.016 * smoothStep(1, 1.3, absAngle);
      }
      let lift = thickness * (1 + 0.16 * noise);
      if (y > 1.64) {
        lift = lerp(-0.008, lift, smoothStep(0.5, 0.8, absAngle));
      }
      if (y > 1.66) {
        lift -= 0.004 * (1 - smoothStep(0.8, 1.1, absAngle));
      }
      lift -= 0.01 * gaussianBump(absAngle, 0.24) * gaussianBump(y - 1.622, 0.01);
      if (y < 1.563) {
        point[1] = y + 0.03 * (1 - Math.cos(angle)) + 0.004 * noise;
      }
      ring.push([point[0] * (1 + lift / radius) * (y < 1.55 ? 0.86 : 1), point[1], point[2] * (1 + lift / radius), 0.8 + 0.2 * noise]);
    }
    rings.push(ring);
  }
  for (const ring of rings) {
    for (let i = columnCount - 2; i > 0; i--) {
      const point = ring[i];
      ring.push([point[0] * 0.8, point[1], point[2] * 0.8]);
    }
  }
  builder.skin(rings, bodyColorSlot.hair, bodyMaterial.hair, headBone, {
    capStart: 1,
  });
  addMustache(builder);
}

export const addMustache = (builder: SkinMeshBuilder) => {
  for (const side of [-1, 1]) {
    builder.tube(
      [
        [0, 1.6435, 0.0955, 0.0036],
        [side * 0.011, 1.6425, 0.0945, 0.0054],
        [side * 0.022, 1.6385, 0.0885, 0.0046],
        [side * 0.031, 1.632, 0.0815, 0.0012],
      ],
      bodyColorSlot.hair,
      bodyMaterial.hair,
      headBone,
      5,
    );
  }
};
