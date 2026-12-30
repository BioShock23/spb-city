import { DEGREE, HIDDEN_PLACE, addTubePath, linearColor } from '../scene-kit.ts';
import { vectorLength } from '../../../shared/math/vector-length.ts';
import { handPoses } from '../../people/hand-poses.ts';
import { clampUnit } from '../../../shared/math/scalar.ts';
import type { PosedPerson } from '../../people/figure.ts';
import type { PropShape } from '../../../shared/geometry/prop-shape.ts';
import type { Stage } from '../scene-engine/stage.ts';

export const TAU = Math.PI * 2;

export const createStretchRod = (stage: Stage, radius: number, color: number[], sides = 6) => {
  const bone = stage.bone(HIDDEN_PLACE);
  stage.mesh(
    {
      bone,
    },
    (painter: PropShape) =>
      painter.cylinder(
        0,
        0,
        0,
        [
          [radius, 0],
          [radius, 1],
        ],
        color,
        sides,
      ),
  );
  return (from?: number[] | 0 | null, to?: number[]) => {
    if (!from) {
      return bone.set(HIDDEN_PLACE);
    }
    const dx = to![0] - from[0];
    const dy = to![1] - from[1];
    const dz = to![2] - from[2];
    const span = vectorLength(dx, dy, dz) || 0.001;
    bone.set({
      x: from[0],
      y: from[1],
      z: from[2],
      a: -Math.atan2(dx, dz) / DEGREE,
      pitch: Math.acos(clampUnit(dy / span, -1, 1)) / DEGREE,
      scale: [1, span, 1],
    });
  };
};

export const addWheel = (painter: PropShape, x: number, y: number, z: number, radius: number, width = 0.2) => {
  addTubePath(
    painter,
    [
      [x, y, z - width / 2],
      [x, y, z + width / 2],
    ],
    radius,
    linearColor('#17181a'),
    14,
  );
  addTubePath(
    painter,
    [
      [x, y, z - width / 2 - 0.01],
      [x, y, z + width / 2 + 0.01],
    ],
    radius * 0.55,
    linearColor('#9aa0a6', 0.1),
    10,
  );
};

export const addHardHat = (stage: Stage, man: PosedPerson, color: string) =>
  stage.mesh(
    {
      man,
      hold: 'head',
    },
    (painter: PropShape) => {
      painter.cylinder(
        0,
        0.005,
        -0.004,
        [
          [0.135, 0],
          [0.13, 0.05],
          [0.105, 0.115],
          [0.05, 0.15],
          [0, 0.155],
        ],
        linearColor(color, 0.1),
        12,
        0.95,
        1.1,
      );
      painter.box(0, 0.01, 0.135, 0.17, 0.016, 0.08, linearColor(color, 0.1));
    },
  );

export const addTrafficCone = (stage: Stage, x: number, z: number) =>
  stage.mesh(
    {
      x,
      z,
    },
    (painter: PropShape) => {
      painter.box(0, 0, 0, 0.4, 0.04, 0.4, linearColor('#22252a'));
      painter.cylinder(
        0,
        0.04,
        0,
        [
          [0.15, 0],
          [0.1, 0.25],
        ],
        linearColor('#ff5a13'),
        10,
      );
      painter.cylinder(
        0,
        0.29,
        0,
        [
          [0.1, 0],
          [0.07, 0.16],
        ],
        linearColor('#f4f4f0'),
        10,
      );
      painter.cylinder(
        0,
        0.45,
        0,
        [
          [0.07, 0],
          [0.03, 0.22],
          [0, 0.22],
        ],
        linearColor('#ff5a13'),
        10,
      );
    },
  );

export const clampNonNegative = (seconds: number) => Math.max(0, seconds);

export const normalizeVector = (vector: number[]) => {
  const magnitude = vectorLength(vector[0], vector[1], vector[2]) || 1;
  return vector.map((component: number) => component / magnitude);
};

export const rejectFromAxis = (vector: number[], axis: number[]) => {
  const projection = vector[0] * axis[0] + vector[1] * axis[1] + vector[2] * axis[2];
  return vector.map((component: number, i: number) => component - axis[i] * projection);
};

interface ShaftGripOptions {
  /** вдоль чего держат, без него от левой руки к правой */
  up?: number[];
  rightPalmNormal?: number[];
  rightElbow?: number[];
  leftPalmNormal?: number[];
  leftElbow?: number[];
}

export const twoHandShaftGrip = (rightPoint: number[], leftPoint: number[], options: ShaftGripOptions = {}) => {
  const shaftDirection = normalizeVector(
    options.up || [rightPoint[0] - leftPoint[0], rightPoint[1] - leftPoint[1], rightPoint[2] - leftPoint[2]],
  );
  return {
    rightGrip: handPoses.grip(
      0,
      rightPoint,
      shaftDirection,
      rejectFromAxis(options.rightPalmNormal || [1, 0, 0], shaftDirection),
      options.rightElbow || [-0.7, -0.8, -0.4],
      {
        root: 1,
      },
    ),
    leftGrip: handPoses.grip(
      1,
      leftPoint,
      shaftDirection,
      rejectFromAxis(options.leftPalmNormal || [-1, 0, 0], shaftDirection),
      options.leftElbow || [0.7, -0.8, -0.4],
      {
        root: 1,
      },
    ),
  };
};
