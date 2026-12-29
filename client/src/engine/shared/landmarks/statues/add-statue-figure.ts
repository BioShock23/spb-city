import { addHead, addWing, createFigureKit, isLowDetail, withPlacement } from './kit.ts';
import type { MeshBuilder } from '../../geometry/mesh-builder.ts';
import type { StatueOptions } from './kit.ts';

/** статуя в полный рост с позой, одеждой и крыльями */
export function addStatueFigure(builder: MeshBuilder, x: number, height: number, y: number, scale: number, turn = 0, material = 23, color = [70, 84, 72], options: StatueOptions = {}) {
  return withPlacement(builder, x, y, turn, () => {
    options = {
      ...options,
      isLowDetail: isLowDetail(options, height),
    };
    const kit = createFigureKit(builder, height, scale, material, color, options.isLowDetail);
    const { addTube: tube, addBall: ball, armorMaterial } = kit;
    const seatShift = options.seat ? -0.86 : 0;
    const isNude = options.nude ?? material == 16;
    const shiftRings = (rings: number[][]) => rings.map(([x, y, z, rx, rz]) => [x, y + seatShift, z, rx, rz]);
    addHead(kit, color, options, seatShift, options.isAtlant ? 0.05 : 0);
    if (isNude) {
      tube(
        shiftRings([
          [-0.01, 0.83, 0, 0.1, 0.15],
          [-0.01, 0.92, 0, 0.115, 0.168],
          [0, 1.02, 0, 0.1, 0.146],
          [0.01, 1.1, 0, 0.097, 0.138],
          [0.02, 1.21, 0, 0.118, 0.162],
          [0.025, 1.33, 0, 0.126, 0.188],
          [0.01, 1.42, 0, 0.1, 0.2],
          [0, 1.475, 0, 0.065, 0.13],
        ]),
        14,
        2,
      );
      for (const side of [1, -1]) {
        ball(0.1, 1.325 + seatShift, side * 0.082, 0.05, 0.062, 0.085);
        ball(-0, 1.415 + seatShift, side * 0.205, 0.072, 0.085, 0.068);
        ball(-0.075, 0.9 + seatShift, side * 0.078, 0.075, 0.095, 0.08);
        ball(-0.075, 1.3 + seatShift, side * 0.09, 0.055, 0.12, 0.075);
        if (!options.isLowDetail) {
          for (const ringY of [1.06, 1.135, 1.205]) {
            ball(0.093, ringY + seatShift, side * 0.034, 0.022, 0.034, 0.032, 6);
          }
        }
      }
    } else if (!options.robe) {
      tube(
        shiftRings([
          [-0.01, options.seat ? 0.8 : 0.66, 0, 0.15, 0.2],
          [0, 0.84, 0, 0.135, 0.18],
          [0.01, 1, 0, 0.112, 0.155],
          [0.015, 1.12, 0, 0.115, 0.158],
          [0.03, 1.3, 0, 0.138, 0.192],
          [0.01, 1.42, 0, 0.11, 0.2],
          [0, 1.48, 0, 0.065, 0.12],
        ]),
        11,
        2,
        armorMaterial,
        8,
      );
    }
    const legColor = isNude ? material : armorMaterial;
    const legUv = isNude ? undefined : 5;
    for (const side of [-1, 1]) {
      if (options.seat) {
        tube(
          [
            [0, 0.06, side * 0.1, 0.11, 0.1],
            [0.2, 0.05, side * 0.24, 0.1, 0.09],
            [0.4, -0.04, side * 0.3, 0.075, 0.07],
            [0.36, -0.24, side * 0.31, 0.066, 0.062],
            [0.3, -0.44, side * 0.3, 0.045, 0.042],
            [0.29, -0.52, side * 0.3, 0.04],
          ],
          9,
          2,
          legColor,
          legUv,
        );
        tube(
          [
            [0.27, -0.54, side * 0.3, 0.035, 0.04],
            [0.4, -0.57, side * 0.31, 0.032, 0.038],
            [0.47, -0.575, side * 0.31, 0.018, 0.026],
          ],
          7,
          1,
        );
      } else if (!options.robe) {
        const footForward = options.stride ? side * 0.17 : side * 0.035;
        const footLift = options.stride ? 0.02 : 0;
        tube(
          [
            [0, 0.93, side * 0.085, 0.105, 0.095],
            [footForward * 0.35 + 0.015, 0.72, side * 0.098, 0.092, 0.086],
            [footForward * 0.6 + 0.02, 0.5, side * 0.1, 0.06, 0.057],
            [footForward * 0.8 - 0.018, 0.36, side * 0.102, 0.064, 0.06],
            [footForward * 0.95 - 0.012, 0.2, side * 0.1, 0.045, 0.042],
            [footForward, 0.08, side * 0.1, 0.036, 0.034],
          ],
          9,
          2,
          legColor,
          legUv,
        );
        tube(
          [
            [footForward - 0.035, 0.045, side * 0.1, 0.04, 0.036],
            [footForward + 0.07, 0.035, side * 0.105, 0.036, 0.046],
            [footForward + 0.16, 0.02, side * 0.115, 0.018, 0.042],
          ],
          7,
          1,
        );
      }
      const shoulder = [0, 1.42 + seatShift, side * 0.2, 0.062, 0.058];
      const armPose = side > 0 ? options.arm : options.arm2;
      const sleeveMaterial = isNude || options.robe ? material : armorMaterial;
      const sleeveUv = isNude || options.robe ? undefined : 3;
      let armRings: number[][];
      if (options.isAtlant) {
        armRings = [
          shoulder,
          [0.03, 1.55, side * 0.31, 0.058, 0.054],
          [0.05, 1.665, side * 0.36, 0.045],
          [-0, 1.735, side * 0.3, 0.05, 0.045],
          [-0.05, 1.765, side * 0.2, 0.032],
          [-0.07, 1.775, side * 0.12, 0.035, 0.045],
        ];
      } else if (armPose == 'up') {
        armRings = [
          shoulder,
          [0.07, 1.55 + seatShift, side * 0.29, 0.055, 0.05],
          [0.12, 1.67 + seatShift, side * 0.33, 0.042],
          [0.15, 1.83 + seatShift, side * 0.33, 0.042, 0.038],
          [0.17, 1.95 + seatShift, side * 0.31, 0.028],
        ];
      } else if (armPose) {
        armRings = [
          shoulder,
          [0.13, 1.36 + seatShift, side * 0.27, 0.055, 0.05],
          [0.27, 1.35 + seatShift, side * 0.28, 0.042],
          [0.42, 1.41 + seatShift, side * 0.26, 0.04, 0.037],
          [0.55, 1.46 + seatShift, side * 0.24, 0.027],
        ];
      } else {
        armRings = [
          shoulder,
          [-0.03, 1.28 + seatShift, side * 0.265, 0.055, 0.05],
          [-0.05, 1.14 + seatShift, side * 0.28, 0.042],
          [0.05, 1 + seatShift, side * 0.27, 0.04, 0.036],
          [0.16, 0.93 + seatShift, side * 0.24, 0.027],
        ];
      }
      tube(armRings, 8, 2, sleeveMaterial, sleeveUv);
      if (!options.isAtlant) {
        const hand = armRings[armRings.length - 1];
        ball(hand[0] + 0.04, hand[1] + (armPose ? 0.02 : -0.02), hand[2], 0.048, 0.032, 0.03, 6);
      }
    }
    if (options.robe) {
      const robeScale = options.seat ? 0.85 : 1;
      if (options.seat) {
        tube(
          shiftRings([
            [0, 1.48, 0, 0.06, 0.12],
            [0.01, 1.4, 0, 0.115, 0.2],
            [0.03, 1.28, 0, 0.135, 0.18],
            [0.02, 1.1, 0, 0.115, 0.15],
            [0, 0.95, 0, 0.14, 0.18],
            [0.02, 0.84, 0, 0.17, 0.22],
          ]),
          12,
          2,
          armorMaterial,
          10,
        );
        tube(
          [
            [0.02, 0.04, 0, 0.15, 0.22],
            [0.26, 0.06, 0, 0.13, 0.25],
            [0.43, -0.03, 0, 0.11, 0.24],
            [0.42, -0.3, 0, 0.1, 0.23],
            [0.4, -0.58, 0, 0.13, 0.26],
          ],
          12,
          2,
          armorMaterial,
          11,
        );
      } else {
        tube(
          [
            [0, 1.48, 0, 0.065, 0.13],
            [0.01, 1.41, 0, 0.115, 0.2],
            [0.03, 1.29, 0, 0.138, 0.18],
            [0.015, 1.1, 0, 0.108, 0.142],
            [0, 0.95, 0.01, 0.135, 0.18],
            [0.03, 0.72, 0.02, 0.155, 0.19],
            [0.05, 0.45, 0.02, 0.165, 0.195],
            [0.02, 0.2, 0, 0.19, 0.215],
            [0, 0.01, 0, 0.23, 0.25],
          ],
          14,
          2,
          armorMaterial,
          12,
        );
      }
      tube(
        shiftRings([
          [0.03, 1.5, 0.12, 0.06, 0.05],
          [0.13, 1.3, 0.03, 0.05, 0.09],
          [0.1, 1.08, -0.08, 0.06, 0.1],
          [0.02, 0.93, -0.18, 0.06, 0.07],
        ]),
        7,
        2,
        armorMaterial,
        4,
      );
    }
    if (options.cloth) {
      const clothMaterial = options.isAtlant ? material : kit.armorMaterial;
      tube(
        shiftRings([
          [-0.01, 1.03, 0, 0.112, 0.158],
          [-0.02, 0.99, 0, 0.135, 0.182],
          [-0.03, 0.9, 0, 0.163, 0.202],
          [-0.015, 0.8, 0, 0.158, 0.207],
          [0, 0.7, 0.01, 0.142, 0.2],
          [0.01, 0.66, 0.02, 0.13, 0.19],
        ]),
        14,
        2,
        clothMaterial,
        9,
      );
      tube(
        shiftRings([
          [-0.01, 1.05, 0, 0.124, 0.17],
          [-0.01, 1.02, 0, 0.14, 0.186],
          [-0.01, 0.98, 0, 0.134, 0.18],
        ]),
        14,
        1,
        clothMaterial,
        3,
      );
      tube(
        shiftRings([
          [0.125, 1, 0.03, 0.045, 0.06],
          [0.15, 0.85, 0.04, 0.04, 0.075],
          [0.15, 0.7, 0.05, 0.035, 0.08],
          [0.14, 0.54, 0.05, 0.02, 0.06],
        ]),
        7,
        2,
        clothMaterial,
        4,
      );
    }
    if (options.cloak) {
      tube(
        options.seat
          ? shiftRings([
              [-0.03, 1.47, 0, 0.07, 0.18],
              [-0.13, 1.3, 0, 0.06, 0.23],
              [-0.22, 1.05, 0, 0.06, 0.29],
              [-0.36, 0.8, 0, 0.06, 0.36],
              [-0.62, 0.66, 0, 0.055, 0.4],
              [-0.92, 0.6, 0, 0.03, 0.36],
            ])
          : shiftRings([
              [-0.03, 1.47, 0, 0.075, 0.18],
              [-0.12, 1.3, 0, 0.06, 0.23],
              [-0.17, 1, 0, 0.065, 0.27],
              [-0.24, 0.6, 0, 0.07, 0.31],
              [-0.32, 0.2, 0, 0.06, 0.32],
              [-0.36, 0.03, 0, 0.05, 0.32],
            ]),
        12,
        2,
        armorMaterial,
        12,
      );
    }
    if (options.wing) {
      for (const side of [1, -1]) {
        addWing(
          builder,
          [-0.1 * scale, height + (1.3 + seatShift) * scale, side * 0.07 * scale],
          side,
          scale * 0.95,
          0.55,
          armorMaterial,
          color,
          options.isLowDetail,
        );
      }
    }
  });
}
