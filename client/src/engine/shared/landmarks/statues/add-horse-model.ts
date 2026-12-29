import { createFigureKit, isLowDetail, withPlacement } from './kit.ts';
import type { MeshBuilder } from '../../geometry/mesh-builder.ts';
import type { StatueOptions } from './kit.ts';
import type { Vec3 } from '../../math/vec3.ts';

/** конь с гривой, ногами, сбруей и седлом, умеет дыбиться */
export function addHorseModel(builder: MeshBuilder, x: number, baseY: number, y: number, scale: number, rearAngle = 0, material = 23, color = [70, 84, 72], options: StatueOptions = {}) {
  return withPlacement(builder, x, y, 0, () => {
    const isLow = isLowDetail(options, baseY);
    const { addTube: tube, addBall: ball, armorMaterial } = createFigureKit(builder, baseY, scale, material, color, isLow);
    const cosRear = Math.cos(rearAngle);
    const sinRear = Math.sin(rearAngle);
    const rearSection = (px: number, py: number, pz?: number, radiusA?: number, radiusB?: number): number[] => [
      (px + 0.75) * cosRear - (py - 1.15) * sinRear - 0.75,
      1.15 + (px + 0.75) * sinRear + (py - 1.15) * cosRear,
      pz!,
      radiusA!,
      (radiusB ?? radiusA)!,
    ];
    const rearSections = (rings: number[][]) => rings.map((ring) => rearSection(...(ring as Vec3)));
    const addMuscle = (x: number, y: number, z: number, halfSpan: number, radiusY: number, radiusZ: number, segments?: number) => {
      const rings = [];
      for (const k of [-1, -0.6, 0, 0.6, 1]) {
        rings.push(
          rearSection(
            x + k * halfSpan,
            y,
            z,
            Math.sqrt(Math.max(0.0004, 1 - k * k)) * radiusY,
            Math.sqrt(Math.max(0.0004, 1 - k * k)) * radiusZ,
          ),
        );
      }
      tube(rings, segments || 9, 2);
    };
    tube(
      rearSections([
        [-1.03, 1.47, 0, 0.13, 0.11],
        [-0.92, 1.47, 0, 0.28, 0.23],
        [-0.72, 1.45, 0, 0.355, 0.3],
        [-0.44, 1.385, 0, 0.325, 0.3],
        [-0.1, 1.3, 0, 0.335, 0.325],
        [0.24, 1.285, 0, 0.385, 0.325],
        [0.5, 1.345, 0, 0.385, 0.285],
        [0.72, 1.44, 0, 0.3, 0.215],
        [0.88, 1.55, 0, 0.17, 0.13],
      ]),
      16,
      3,
    );
    tube(
      rearSections([
        [0.58, 1.5, 0, 0.35, 0.175],
        [0.8, 1.72, 0, 0.285, 0.14],
        [0.98, 1.95, 0, 0.215, 0.108],
        [1.1, 2.12, 0, 0.165, 0.088],
        [1.17, 2.23, 0, 0.11, 0.07],
      ]),
      13,
      3,
    );
    tube(
      rearSections([
        [1.08, 2.24, 0, 0.085, 0.06],
        [1.18, 2.2, 0, 0.17, 0.096],
        [1.3, 2.07, 0, 0.176, 0.104],
        [1.42, 1.91, 0, 0.122, 0.078],
        [1.52, 1.77, 0, 0.092, 0.066],
        [1.6, 1.66, 0, 0.09, 0.07],
        [1.645, 1.59, 0, 0.05, 0.045],
      ]),
      12,
      2,
    );
    for (const side of [1, -1]) {
      addMuscle(-0.72, 1.42, side * 0.17, 0.27, 0.29, 0.165);
      addMuscle(0.5, 1.36, side * 0.165, 0.22, 0.31, 0.145);
      addMuscle(0.78, 1.36, side * 0.085, 0.1, 0.17, 0.1);
      if (!isLow) {
        addMuscle(1.27, 2.05, side * 0.05, 0.1, 0.1, 0.062);
        const eye = rearSection(1.32, 2.115, side * 0.092);
        ball(eye[0], eye[1], eye[2], 0.026, 0.022, 0.018, 6);
        const nostril = rearSection(1.62, 1.665, side * 0.05);
        ball(nostril[0], nostril[1], nostril[2], 0.026, 0.02, 0.02, 6);
      }
      tube(
        rearSections([
          [1.13, 2.27, side * 0.055, 0.042, 0.032],
          [1.15, 2.36, side * 0.07, 0.036, 0.024],
          [1.18, 2.45, side * 0.066, 0.006, 0.006],
        ]),
        6,
        1,
      );
    }
    const lockCount = isLow ? 4 : 9;
    for (let i = 0; i < lockCount; i++) {
      const t = i / (lockCount - 1);
      const maneX = 0.55 + 0.6 * t;
      const maneY = 1.83 + 0.46 * Math.pow(t, 0.85);
      const drop = 0.34 + 0.1 * Math.sin(i * 2.3);
      tube(
        rearSections([
          [maneX, maneY - 0.02, 0, 0.05, 0.05],
          [maneX - 0.05, maneY + 0.025, 0.075, 0.055, 0.045],
          [maneX - 0.1 - 0.03 * Math.sin(i), maneY - drop * 0.45, 0.15 - 0.03 * t, 0.06, 0.032],
          [maneX - 0.02 - 0.1 * (i & 1), maneY - drop, 0.165 - 0.04 * t, 0.028, 0.018],
        ]),
        6,
        2,
        armorMaterial,
        4,
      );
    }
    tube(
      rearSections([
        [1.12, 2.33, 0, 0.04, 0.05],
        [1.24, 2.29, 0.01, 0.04, 0.045],
        [1.34, 2.16, 0.02, 0.02, 0.03],
      ]),
      6,
      2,
      armorMaterial,
      3,
    );
    for (const [shiftX, shiftZ, lengthScale] of isLow
      ? [[0, 0, 1]]
      : [
          [0, 0, 1],
          [-0.08, 0.05, 0.86],
          [0.07, -0.05, 0.92],
        ]) {
      tube(
        [
          rearSection(-1, 1.6, 0, 0.06),
          rearSection(-1.16, 1.63, shiftZ * 0.4, 0.085, 0.07),
          [rearSection(-1.16, 1.6)[0] - 0.24 + shiftX, rearSection(-1.1, 1.55)[1] - 0.2, shiftZ, 0.11, 0.09],
          [rearSection(-1.16, 1.6)[0] - 0.3 + shiftX, 0.98 - 0.1 * lengthScale, shiftZ * 1.4, 0.115, 0.09],
          [rearSection(-1.16, 1.6)[0] - 0.2 + shiftX * 1.6, 0.75 - 0.35 * lengthScale, shiftZ * 1.9, 0.05, 0.045],
        ].map((ring, i) => ring),
        9,
        3,
        armorMaterial,
        6,
      );
    }
    const addHoof = (x: number, y: number, z: number, toe = 0) =>
      tube(
        [
          [x - 0.012, y + 0.085, z, 0.058, 0.055],
          [x + 0.012 + toe * 0.02, y + 0.045, z, 0.074, 0.068],
          [x + 0.03 + toe * 0.05, y + 0.004, z, 0.088, 0.08],
        ],
        9,
        1,
      );
    for (const side of [-1, 1]) {
      const legZ = side * 0.17;
      const stride = rearAngle ? (side > 0 ? 0.13 : -0.1) : options.step ? (side > 0 ? 0.2 : -0.2) : side > 0 ? 0.08 : -0.1;
      const hip = rearSection(-0.74, 1.3, legZ, 0.28, 0.16);
      tube(
        [
          hip,
          [-0.6 + stride * 0.5 - sinRear * 0.05, 1, legZ * 1.08, 0.2, 0.125],
          [-0.74 + stride * 0.8, 0.76, legZ * 1.02, 0.115, 0.08],
          [-0.9 + stride, 0.585, legZ, 0.082, 0.06],
          [-0.875 + stride, 0.46, legZ, 0.056, 0.044],
          [-0.85 + stride, 0.28, legZ, 0.048, 0.042],
          [-0.82 + stride, 0.15, legZ, 0.06, 0.054],
          [-0.79 + stride, 0.09, legZ, 0.05, 0.048],
        ],
        10,
        2,
      );
      addHoof(-0.785 + stride, 0, legZ);
      const addRaisedLeg = (x: number, y: number, lift: number) => {
        tube(
          [
            [x, y, legZ, 0.2, 0.125],
            [x + 0.14, y - 0.1, legZ, 0.15, 0.105],
            [x + 0.36, y - 0.12 + lift * 0.7, legZ, 0.095, 0.075],
            [x + 0.5, y - 0.1 + lift, legZ, 0.078, 0.07],
            [x + 0.51, y - 0.24 + lift, legZ, 0.05, 0.044],
            [x + 0.45, y - 0.42 + lift, legZ, 0.045, 0.04],
            [x + 0.39, y - 0.52 + lift, legZ, 0.057, 0.052],
            [x + 0.4, y - 0.58 + lift, legZ, 0.045, 0.044],
          ],
          10,
          2,
        );
        tube(
          [
            [x + 0.4, y - 0.57 + lift, legZ, 0.055],
            [x + 0.44, y - 0.63 + lift, legZ, 0.07, 0.065],
            [x + 0.5, y - 0.68 + lift, legZ, 0.078, 0.072],
          ],
          9,
          1,
        );
      };
      if (rearAngle > 0.15) {
        const rearedHip = rearSection(0.6, 1.32, legZ);
        addRaisedLeg(rearedHip[0], rearedHip[1], side > 0 ? 0.14 : -0.06);
      } else if (options.step && side > 0) {
        addRaisedLeg(0.56, 1.24, 0.02);
      } else {
        const lean = options.step ? -0.12 : 0;
        tube(
          [
            [0.6, 1.32, legZ, 0.2, 0.125],
            [0.6 + lean * 0.2, 1.06, legZ, 0.14, 0.105],
            [0.61 + lean * 0.5, 0.78, legZ, 0.088, 0.075],
            [0.63 + lean * 0.7, 0.62, legZ, 0.075, 0.068],
            [0.625 + lean * 0.85, 0.5, legZ, 0.052, 0.045],
            [0.62 + lean, 0.28, legZ, 0.046, 0.042],
            [0.63 + lean, 0.15, legZ, 0.058, 0.053],
            [0.645 + lean, 0.09, legZ, 0.048, 0.046],
          ],
          10,
          2,
        );
        addHoof(0.65 + lean, 0, legZ);
      }
    }
    if (!isLow && options.tack !== 0) {
      const addStrap = (strapPoints: number[][], thickness: number) =>
        tube(
          strapPoints.map((point) => [...rearSection(...(point as Vec3)).slice(0, 3), thickness, thickness]),
          5,
          1,
        );
      const makeLoop = (x: number, y: number, axis: number[], halfHeight: number, halfWidth: number) =>
        [0, 1, 2, 3, 4, 5, 6, 7, 8].map((i) => {
          const angle = (i * Math.PI) / 4;
          return [x + Math.cos(angle) * halfHeight * axis[0], y + Math.cos(angle) * halfHeight * axis[1], Math.sin(angle) * halfWidth];
        });
      addStrap(makeLoop(1.555, 1.755, [0.8, 0.6], 0.094, 0.067), 0.011);
      addStrap(makeLoop(1.2, 2.17, [0.75, 0.66], 0.176, 0.104), 0.011);
      if (options.rein) {
        for (const side of [1, -1]) {
          addStrap(
            [
              [1.6, 1.68, side * 0.066],
              [(1.6 + options.rein[0]) / 2, (1.68 + options.rein[1]) / 2 - 0.06, side * 0.12 + options.rein[2] * 0.4],
              options.rein,
            ],
            0.011,
          );
        }
      }
    }
    if (options.saddle) {
      tube(
        rearSections([
          [-0.34, 1.36, 0, 0.342, 0.318],
          [-0.33, 1.37, 0, 0.352, 0.33],
          [0.1, 1.3, 0, 0.372, 0.342],
          [0.11, 1.3, 0, 0.36, 0.33],
        ]),
        16,
        2,
        armorMaterial,
        7,
      );
      tube(
        rearSections([
          [-0.4, 1.78, 0, 0.03, 0.17],
          [-0.25, 1.72, 0, 0.06, 0.2],
          [0, 1.69, 0, 0.05, 0.18],
          [0.12, 1.76, 0, 0.03, 0.12],
        ]),
        8,
        2,
      );
    }
  });
}
