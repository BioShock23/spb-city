import { addFeather, createFigureKit, withPlacement } from './kit.ts';
import type { MeshBuilder } from '../../geometry/mesh-builder.ts';
import type { StatueOptions } from './kit.ts';

/** лев сидящий, лежащий или стоящий, с крыльями по желанию */
export function addLionModel(builder: MeshBuilder, x: number, baseY: number, y: number, scale: number, turn = 0, material = 23, color = [46, 46, 44], options: StatueOptions = {}) {
  return withPlacement(builder, x, y, turn, () => {
    const { addTube: tube, addBall: ball, armorMaterial } = createFigureKit(builder, baseY, scale, material, color);
    const pose = options.pose || 'sit';
    const chestForward = pose == 'sit' ? 0 : 0.42;
    const chestLift = pose == 'sit' ? 0 : pose == 'lie' ? -0.28 : -0.1;
    if (pose == 'sit') {
      tube(
        [
          [-0.42, 0.13, 0, 0.12, 0.15],
          [-0.36, 0.24, 0, 0.2, 0.2],
          [-0.2, 0.42, 0, 0.21, 0.185],
          [0, 0.58, 0, 0.2, 0.17],
          [0.13, 0.72, 0, 0.17, 0.15],
        ],
        13,
        2,
      );
      for (const side of [1, -1]) {
        ball(-0.24, 0.2, side * 0.14, 0.21, 0.2, 0.1, 10);
        tube(
          [
            [-0.2, 0.07, side * 0.2, 0.07, 0.06],
            [-0.02, 0.05, side * 0.22, 0.055, 0.06],
            [0.1, 0.035, side * 0.22, 0.035, 0.06],
          ],
          7,
          1,
        );
        tube(
          [
            [0.1, 0.66, side * 0.1, 0.12, 0.08],
            [0.16, 0.44, side * 0.115, 0.075, 0.062],
            [0.17, 0.22, side * 0.115, 0.055, 0.05],
            [0.17, 0.08, side * 0.115, 0.055, 0.052],
            [0.24, 0.045, side * 0.115, 0.045, 0.065],
            [0.3, 0.03, side * 0.115, 0.025, 0.055],
          ],
          9,
          2,
        );
      }
      tube(
        [
          [-0.44, 0.1, 0, 0.045],
          [-0.6, 0.12, 0.05, 0.035],
          [-0.66, 0.3, 0.1, 0.03],
          [-0.58, 0.42, 0.1, 0.045],
          [-0.52, 0.44, 0.1, 0.02],
        ],
        7,
        2,
      );
    } else {
      const isLying = pose == 'lie';
      const bodyY = isLying ? 0.24 : 0.55;
      tube(
        [
          [-0.62, bodyY + 0.02, 0, 0.13, 0.12],
          [-0.5, bodyY + 0.03, 0, 0.2, 0.18],
          [-0.2, bodyY, 0, 0.185, 0.17],
          [0.12, bodyY + 0.02, 0, 0.2, 0.175],
          [0.34, bodyY + 0.08, 0, 0.19, 0.16],
          [0.44, bodyY + 0.16, 0, 0.14, 0.13],
        ],
        13,
        2,
      );
      for (const side of [1, -1]) {
        if (isLying) {
          ball(-0.46, 0.2, side * 0.15, 0.2, 0.19, 0.09, 10);
          tube(
            [
              [-0.42, 0.06, side * 0.2, 0.07],
              [-0.2, 0.05, side * 0.22, 0.055, 0.06],
              [-0.08, 0.035, side * 0.22, 0.035, 0.06],
            ],
            7,
            1,
          );
          tube(
            [
              [0.26, 0.28, side * 0.14, 0.12, 0.08],
              [0.24, 0.1, side * 0.17, 0.08, 0.07],
              [0.45, 0.07, side * 0.17, 0.062],
              [0.66, 0.06, side * 0.17, 0.055, 0.065],
              [0.75, 0.035, side * 0.17, 0.03, 0.06],
            ],
            8,
            2,
          );
        } else {
          const step = side * 0.1;
          tube(
            [
              [-0.5, 0.55, side * 0.09, 0.18, 0.09],
              [-0.44 + step * 0.5, 0.36, side * 0.11, 0.1, 0.07],
              [-0.56 + step, 0.2, side * 0.11, 0.05],
              [-0.52 + step, 0.06, side * 0.11, 0.05],
              [-0.44 + step, 0.03, side * 0.11, 0.035, 0.06],
            ],
            8,
            2,
          );
          const pawLift = side > 0 && options.ball ? 0.16 : 0;
          tube(
            [
              [0.3, 0.6, side * 0.1, 0.15, 0.085],
              [0.32 - step, 0.38, side * 0.115, 0.08, 0.065],
              [0.34 - step + pawLift, 0.2 + pawLift, side * 0.115, 0.05],
              [0.36 - step + pawLift * 1.4, 0.06 + pawLift, side * 0.115, 0.05],
              [0.44 - step + pawLift * 1.4, 0.03 + pawLift, side * 0.115, 0.035, 0.06],
            ],
            8,
            2,
          );
        }
      }
      tube(
        isLying
          ? [
              [-0.62, 0.2, 0, 0.045],
              [-0.78, 0.1, 0.08, 0.035],
              [-0.7, 0.05, 0.24, 0.03],
              [-0.5, 0.05, 0.3, 0.045],
              [-0.42, 0.05, 0.3, 0.015],
            ]
          : [
              [-0.64, 0.6, 0, 0.045],
              [-0.78, 0.5, 0, 0.035],
              [-0.82, 0.26, 0.02, 0.028],
              [-0.92, 0.18, 0.03, 0.045],
              [-0.98, 0.2, 0.03, 0.015],
            ],
        7,
        2,
      );
    }
    const chestRing = (x: number, y: number, z: number, ...radii: number[]) => [x + chestForward, y + chestLift, z, ...radii];
    tube(
      [
        chestRing(0, 0.58, 0, 0.2, 0.18),
        chestRing(0.07, 0.74, 0, 0.235, 0.215),
        chestRing(0.13, 0.88, 0, 0.225, 0.225),
        chestRing(0.15, 1, 0, 0.16, 0.17),
        chestRing(0.12, 1.08, 0, 0.07, 0.08),
      ],
      15,
      2,
      armorMaterial,
      17,
    );
    tube(
      [
        chestRing(0.12, 0.96, 0, 0.13, 0.13),
        chestRing(0.24, 0.955, 0, 0.13, 0.125),
        chestRing(0.32, 0.935, 0, 0.105, 0.1),
        chestRing(0.385, 0.915, 0, 0.066, 0.056),
        chestRing(0.44, 0.905, 0, 0.05, 0.05),
        chestRing(0.455, 0.9, 0, 0.02, 0.02),
      ],
      11,
      2,
    );
    for (const side of [1, -1]) {
      ball(0.405 + chestForward, 0.865 + chestLift, side * 0.036, 0.062, 0.045, 0.05, 8);
      ball(0.27 + chestForward, 0.875 + chestLift, side * 0.085, 0.08, 0.075, 0.05, 7);
      ball(0.335 + chestForward, 0.995 + chestLift, side * 0.052, 0.04, 0.02, 0.038, 6);
      ball(0.36 + chestForward, 0.965 + chestLift, side * 0.055, 0.018, 0.017, 0.02, 6);
      tube(
        [
          chestRing(0.17, 1.03, side * 0.12, 0.045, 0.04),
          chestRing(0.17, 1.09, side * 0.15, 0.04, 0.03),
          chestRing(0.19, 1.13, side * 0.155, 0.012, 0.012),
        ],
        6,
        1,
      );
    }
    ball(0.46 + chestForward, 0.925 + chestLift, 0, 0.024, 0.022, 0.04, 6);
    tube([chestRing(0.3, 0.83, 0, 0.05, 0.07), chestRing(0.4, 0.815, 0, 0.036, 0.05), chestRing(0.43, 0.81, 0, 0.012, 0.02)], 7, 1);
    for (let i = 0; i < 13; i++) {
      const angle = (i / 12 - 0.5) * 4.9;
      const cosAngle = Math.cos(angle);
      const sinAngle = Math.sin(angle);
      const isOdd = i & 1;
      tube(
        [
          chestRing(0.2, 0.93 + cosAngle * 0.13, sinAngle * 0.13, 0.04, 0.05),
          chestRing(0.215 - isOdd * 0.03, 0.93 + cosAngle * 0.2, sinAngle * 0.195, 0.05, 0.05),
          chestRing(0.15 - isOdd * 0.03, 0.9 + cosAngle * 0.27, sinAngle * 0.25, 0.04, 0.045),
          chestRing(0.08, 0.82 + cosAngle * 0.28, sinAngle * 0.255, 0.012, 0.015),
        ],
        6,
        2,
        armorMaterial,
        4,
      );
    }
    for (let i = 0; i < 5; i++) {
      const z = (i - 2) * 0.065;
      tube(
        [
          chestRing(0.23, 0.78, z, 0.04, 0.045),
          chestRing(0.26, 0.68, z * 1.15, 0.045, 0.05),
          chestRing(0.24, 0.56, z * 1.1, 0.03, 0.035),
          chestRing(0.24, 0.49, z, 0.008, 0.01),
        ],
        6,
        2,
        armorMaterial,
        4,
      );
    }
    if (options.wing) {
      for (const side of [1, -1]) {
        for (const [featherCount, reach, featherWidth, layerShift] of [
          [8, 0.98, 0.075, 0],
          [7, 0.6, 0.075, 0.022],
          [5, 0.34, 0.075, 0.04],
        ]) {
          for (let i = 0; i < featherCount; i++) {
            const t = i / (featherCount - 1);
            const angle = ((98 + 76 * t) * Math.PI) / 180;
            const featherLength = reach * (1 - 0.34 * t * t);
            const root = [-0.02 - 0.1 * t, 0.52 + 0 * t, side * (0.15 + layerShift)];
            addFeather(
              builder,
              [root[0] * scale, baseY + root[1] * scale, root[2] * scale],
              [
                (root[0] + Math.cos(angle) * featherLength) * scale,
                baseY + (root[1] + Math.sin(angle) * featherLength) * scale,
                (root[2] + side * (0.04 + 0.13 * featherLength)) * scale,
              ],
              featherWidth * scale * (1 + 0.5 * ((reach < 0.9) as unknown as number)),
              [0.12 * side * 0, 0.08, side * 0.99],
              11,
              [255, 190, 70],
            );
          }
        }
      }
    }
  });
}
