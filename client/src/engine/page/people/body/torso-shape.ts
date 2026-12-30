import { clampUnit, lerp } from '../../../shared/math/scalar.ts';
import { gaussianBump, makeSpline, smoothStep } from '../mesh-builder.ts';
import { clothDrape } from './cloth.ts';
import type { BodyOptions } from './outfit.ts';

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

export const getTorsoBones = (point: number[]) =>
  point[1] > 0.97
    ? [0, 1, clampUnit((point[1] - 0.97) / 0.13)]
    : [0, point[0] > 0 ? 7 : 9, 0.62 * smoothStep(0.93, 0.45, point[1]) * smoothStep(0, 0.07, Math.abs(point[0]))];

export const collarBones = [1, 1, 0];

const cachedTorsoSection = [0, 0, 0];

let cachedTorsoPerson: BodyOptions | 0 = 0;

let cachedTorsoY = 0;

let cachedTorsoDrape = 0;

/** полуширина, перед и спина туловища на высоте */
export const getTorsoSection = (person: BodyOptions, y: number, drape = 0) => {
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

export const getTorsoEllipse = (person: BodyOptions, y: number) => {
  const [halfWidth, frontDepth, backDepth] = getTorsoSection(person, y, (clothDrape[person.wear || 'zip'] || clothDrape.zip)[0]);
  return [halfWidth, (frontDepth + backDepth) / 2, (frontDepth - backDepth) / 2];
};

export const torsoSquareness = 2 / 2.25;

/** точка поверхности туловища с грудью и складками спины */
export const getTorsoPoint = (person: BodyOptions, y: number, angle: number, offset: number, drape: number) => {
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
