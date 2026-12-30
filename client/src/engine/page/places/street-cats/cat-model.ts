import { clamp } from '../../../shared/math/scalar.ts';
import { catJointParents } from './skeleton.ts';
import { catRingXY, catRingXZ, mergeSkinnedParts } from './skinned-parts.ts';
import type { PropShape } from '../../../shared/geometry/prop-shape.ts';
import type { WorldContext } from '../../player/on-foot.ts';
import type { Flag } from '../../../shared/math/scalar.ts';
import type { AddPart, SkinnedPart } from './skinned-parts.ts';

const white = [0, 0, 0, 0];

const addBody = (addPart: AddPart, isLowDetail: Flag | undefined, sides: number) => {
  addPart(
    (painter: PropShape) =>
      painter.loft(
        (isLowDetail
          ? [
              [-0.21, 0.235, 0.03, 0.035],
              [-0.12, 0.215, 0.062, 0.072],
              [0.08, 0.215, 0.056, 0.07],
              [0.17, 0.27, 0.034, 0.04],
            ]
          : [
              [-0.215, 0.24, 0.022, 0.026],
              [-0.19, 0.228, 0.05, 0.056],
              [-0.12, 0.216, 0.063, 0.07],
              [-0.03, 0.212, 0.062, 0.068],
              [0.06, 0.214, 0.056, 0.07],
              [0.12, 0.23, 0.052, 0.066],
              [0.17, 0.265, 0.04, 0.046],
              [0.2, 0.29, 0.03, 0.034],
            ]
        ).map(([z, y, halfWidth, halfHeight]) => catRingXY(0, y, z, halfWidth, halfHeight, sides)),
        white,
        1,
      ),
    (point: number[]) => [0, 1, clamp((point[2] + 0.09) / 0.14, 0, 1)],
    (point: number[]) => [point[1] < 0.175 ? 1 : point[2] > 0.13 && point[1] < 0.25 ? 0.8 : 0, point[2] * 150],
  );
};

const addHeadAndEars = (addPart: AddPart, isLowDetail: Flag | undefined, sides: number) => {
  addPart(
    (painter: PropShape) => {
      painter.loft(
        (isLowDetail
          ? [
              [0.15, 0.305, 0.036, 0.034],
              [0.21, 0.325, 0.052, 0.047],
              [0.265, 0.305, 0.018, 0.018],
            ]
          : [
              [0.145, 0.31, 0.03, 0.028],
              [0.165, 0.32, 0.046, 0.042],
              [0.2, 0.327, 0.054, 0.049],
              [0.232, 0.322, 0.047, 0.042],
              [0.25, 0.308, 0.03, 0.027],
              [0.268, 0.302, 0.019, 0.017],
            ]
        ).map(([z, y, halfWidth, halfHeight]) => catRingXY(0, y, z, halfWidth, halfHeight, sides)),
        white,
        1,
      );
      for (const side of [1, -1]) {
        const earVertices = [
          [side * 0.05, 0.352, 0.19],
          [side * 0.014, 0.37, 0.2],
          [side * 0.04, 0.418, 0.185],
          [side * 0.034, 0.352, 0.168],
        ].map((corner) => painter.addVertex(corner, [0, 0.25, 0.95], white));
        painter.indices.push(
          earVertices[0],
          earVertices[1],
          earVertices[2],
          earVertices[1],
          earVertices[3],
          earVertices[2],
          earVertices[3],
          earVertices[0],
          earVertices[2],
        );
      }
    },
    () => [2, 2, 0],
    (point: number[]) => [point[2] > 0.238 || point[1] < 0.292 ? 0.95 : 0, point[1] * 210],
  );
};

const addEyesAndNose = (addPart: AddPart, isLowDetail: Flag | undefined) => {
  addPart(
    (painter: PropShape) => {
      for (const side of [1, -1]) {
        const eyeX = side * 0.024;
        const eyeY = 0.334;
        const eyeZ = 0.2512;
        const addEyeQuad = (halfWidth: number, halfHeight: number, color: number[], depth = 0) => {
          const corners = [
            [eyeX - halfWidth, eyeY - halfHeight * 0.8, eyeZ + depth - 0.001 * side * 0],
            [eyeX + halfWidth, eyeY - halfHeight, eyeZ + depth],
            [eyeX + halfWidth, eyeY + halfHeight * 0.8, eyeZ + depth - 0.004],
            [eyeX - halfWidth, eyeY + halfHeight, eyeZ + depth - 0.004],
          ].map((corner) =>
            painter.addVertex(
              [corner[0], corner[1], corner[2] - Math.abs(corner[0] - side * 0.012) * 0.28],
              [side * 0.3, 0.1, 0.95],
              color,
            ),
          );
          painter.indices.push(corners[0], corners[1], corners[2], corners[0], corners[2], corners[3]);
        };
        addEyeQuad(0.0115, 0.0095, [0.42, 0.5, 0.06, 0.9]);
        if (!isLowDetail) {
          addEyeQuad(0.0028, 0.0085, [0.005, 0.005, 0.005, 0.1], 0.0012);
        }
      }
      if (!isLowDetail) {
        painter.box(0, 0.308, 0.268, 0.014, 0.009, 0.006, [0.4, 0.12, 0.11, 0.1]);
      }
    },
    () => [2, 2, 0],
    0,
  );
};

const addTail = (addPart: AddPart, isLowDetail: Flag | undefined) => {
  addPart(
    (painter: PropShape) =>
      painter.loft(
        (isLowDetail
          ? [
              [-0.19, 0.017],
              [-0.32, 0.015],
              [-0.45, 0.007],
            ]
          : [
              [-0.185, 0.02],
              [-0.24, 0.0175],
              [-0.285, 0.0165],
              [-0.325, 0.016],
              [-0.365, 0.0155],
              [-0.41, 0.014],
              [-0.45, 0.006],
            ]
        ).map(([z, radius]) => catRingXY(0, 0.255, z, radius, radius, isLowDetail ? 3 : 5)),
        white,
        1,
      ),
    (point: number[]) => {
      const along = -point[2];
      return along < 0.25
        ? [0, 3, clamp((along - 0.185) / 0.03, 0, 1)]
        : along < 0.33
          ? [3, 4, clamp((along - 0.26) / 0.05, 0, 1)]
          : [4, 5, clamp((along - 0.34) / 0.05, 0, 1)];
    },
    (point: number[]) => [point[2] < -0.43 ? 0.4 : 0, point[2] * 170],
  );
};

const addLegs = (addPart: AddPart, isLowDetail: Flag | undefined) => {
  for (const [joint, side, legZ] of [
    [6, 1, 0.105],
    [8, -1, 0.105],
    [10, 1, -0.13],
    [12, -1, -0.13],
  ]) {
    const isHind = joint > 8;
    const legX = side * (isHind ? 0.052 : 0.045);
    const legProfile = isHind
      ? [
          [0.235, 0.026, 0.05, 0],
          [0.17, 0.026, 0.042, 0.002],
          [0.105, 0.0165, 0.022, -0.018],
          [0.03, 0.0145, 0.016, -0.014],
          [0.012, 0.018, 0.028, 0.002],
          [0, 0.017, 0.027, 0.002],
        ]
      : [
          [0.235, 0.022, 0.036, 0],
          [0.17, 0.02, 0.027, 0],
          [0.105, 0.016, 0.018, -0.004],
          [0.03, 0.0135, 0.0145, -0.002],
          [0.012, 0.018, 0.026, 0.009],
          [0, 0.017, 0.025, 0.009],
        ];
    addPart(
      (painter: PropShape) =>
        painter.loft(
          (isLowDetail ? [legProfile[0], legProfile[2], legProfile[5]] : legProfile).map(([y, halfWidth, halfDepth, offsetZ]) =>
            catRingXZ(legX, y, legZ + offsetZ, halfWidth, halfDepth, isLowDetail ? 3 : 6),
          ),
          white,
        ),
      (point: number[]) =>
        point[1] > 0.14
          ? [catJointParents[joint], joint, clamp((0.24 - point[1]) / 0.05, 0, 1)]
          : [joint, joint + 1, clamp((0.135 - point[1]) / 0.06, 0, 1)],
      (point: number[]) => [point[1] < 0.035 ? 1 : point[1] < 0.1 ? 0.35 : 0, point[1] * 150],
    );
  }
};

/** модель кота из лофтов с весами костей */
export function createCatGeometry(toGeometry: WorldContext['proto'], isLowDetail?: Flag) {
  const parts: SkinnedPart[] = [];
  const addPart: AddPart = (draw, skinOf, markOf) => parts.push([toGeometry(draw), skinOf, markOf]);
  const sides = isLowDetail ? 5 : 8;
  addBody(addPart, isLowDetail, sides);
  addHeadAndEars(addPart, isLowDetail, sides);
  addEyesAndNose(addPart, isLowDetail);
  addTail(addPart, isLowDetail);
  addLegs(addPart, isLowDetail);
  return mergeSkinnedParts(parts);
}
