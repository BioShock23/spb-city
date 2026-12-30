import { DataTexture, Euler, FloatType, Matrix4, RGBAFormat, Vector3 } from 'three';
import { peopleConstant22 } from './mesh-builder.ts';
import { handOptionIds } from './body.ts';
import { makeWalkPose } from './pose-library.ts';
import { PosedPerson } from './figure.ts';
import {
  aimedGrip,
  cameraGripLeft,
  cameraGripRight,
  chestHoldGrip,
  crossedArmLeft,
  crossedArmRight,
  eyePoint,
  heldItemGrip,
  idleStandPose,
  jacketPocketGrip,
  kneeGrip,
  lapGrip,
  mirrorGrip,
  offsetGrip,
  phoneGripLeft,
  phoneGripRaised,
  phoneGripRight,
  pocketGrip,
  pramBarGrip,
  setArmSwing,
  sinTurns,
  sitRelaxedPose,
  sitUprightPose,
  strapGrip,
  swayBonesLight,
  swayBonesStrong,
  walkPose,
  withHandGrips,
} from './poses.ts';
import type { Vec3 } from '../../shared/math/vec3.ts';
import type { DogSway, PoseAnimation } from './poses.ts';

type ClipSource = [frameCount: number, pose: PoseAnimation, dogSway?: DogSway, period?: number];

/** клип толпы: номер первого кадра в текстуре, длительность круга в секундах (0 у походки), длина шага в метрах */
export type CrowdClip = ClipSource & {
  firstFrame: number;
  period: number;
  strideLength: number;
  /** на сколько рука не дотянулась до хвата */
  miss?: number;
};

/** все анимации прохожих: походки, стояние, сидение, действия */
export const crowdClips = {
  w: [16, walkPose()],
  wf: [
    16,
    walkPose({
      a: 0.94,
      hip: 2.2,
      torsoTwist: 1.2,
      leftArm: [-2, 8, 0, 15],
      rightArm: [-2, 8, 0, 15],
      leftKnee: 0.9,
      rightKnee: 0.9,
      lean: 1,
      head: -2,
    }),
  ],
  old: [
    16,
    walkPose({
      a: 0.62,
      lean: 15,
      head: -13,
      kneeBend: 9,
      torsoTwist: 0.6,
      leftArm: [8, 8, 0, 24],
      rightArm: [8, 8, 0, 24],
      leftKnee: 0.6,
      rightKnee: 0.6,
    }),
  ],
  brisk: [
    16,
    walkPose({
      a: 1.1,
      lean: 5,
      torsoTwist: 1.3,
      leftArm: [0, 6, 0, 24],
      rightArm: [0, 6, 0, 24],
      leftKnee: 1.3,
      rightKnee: 1.3,
    }),
  ],
  poc: [
    16,
    withHandGrips(
      walkPose({
        lean: 4,
        head: 3,
        torsoTwist: 0.7,
      }),
      pocketGrip,
      mirrorGrip(pocketGrip),
      0.006,
    ),
  ],
  pocJ: [
    16,
    withHandGrips(
      walkPose({
        lean: 4,
        head: 2,
        torsoTwist: 0.7,
      }),
      jacketPocketGrip,
      mirrorGrip(jacketPocketGrip),
      0.005,
    ),
  ],
  hun: [
    16,
    withHandGrips(
      walkPose({
        a: 0.96,
        lean: 10,
        head: 9,
        torsoTwist: 0.5,
      }),
      jacketPocketGrip,
      mirrorGrip(jacketPocketGrip),
      0.005,
    ),
  ],
  phone: [
    16,
    withHandGrips(
      walkPose({
        a: 0.84,
        lean: 3,
        head: 22,
        torsoTwist: 0.45,
      }),
      phoneGripRight,
      0,
      0.006,
    ),
  ],
  pram: [
    16,
    withHandGrips(
      walkPose({
        a: 0.92,
        lean: 5,
        head: 4,
        torsoTwist: 0.3,
      }),
      pramBarGrip,
      mirrorGrip(pramBarGrip),
      0,
    ),
  ],
  cart: [
    16,
    withHandGrips(
      walkPose({
        a: 0.62,
        lean: 14,
        head: -10,
        kneeBend: 7,
        torsoTwist: 0.4,
      }),
      0,
      {
        root: 1,
        handPoint: [0.22, 0.885, -0.15],
        fingerDirection: [0.05, -1, -0.1],
        palmNormal: [0, 0.1, -1],
        elbowDirection: [0.6, 0.1, -1],
      },
      0,
    ),
  ],
  umb: [
    16,
    withHandGrips(
      walkPose({
        a: 0.82,
        lean: 1,
        torsoTwist: 0.2,
        leftArm: [1, 5, 0, 13],
        leftKnee: 0.42,
      }),
      chestHoldGrip,
      0,
      0.0015,
    ),
  ],
  str: [
    16,
    withHandGrips(
      walkPose({
        lean: 6,
        head: -3,
        torsoTwist: 0.6,
      }),
      strapGrip,
      mirrorGrip(strapGrip),
      0,
    ),
  ],
  dog: [
    16,
    walkPose({
      rightArm: [13, 11, 0, 30],
      rightKnee: 0.2,
      lean: 1,
    }),
    swayBonesStrong,
  ],
  case: [
    16,
    walkPose({
      rightArm: [0, 7, 0, 7],
      rightKnee: 0.3,
      a: 1.03,
      lean: 3,
    }),
  ],
  run: [
    14,
    (t: number) => {
      const swing = sinTurns(t);
      const pose = makeWalkPose(t, 1.35);
      pose.torso = [11, 10 * swing, 0];
      pose.leftKnee += 22;
      pose.rightKnee += 22;
      return setArmSwing(pose, [-4, 10, 0, 88], [-4, 10, 0, 88], swing, 1.7, 1.7);
    },
  ],
  stick: [
    16,
    walkPose({
      a: 0.6,
      lean: 14,
      head: -12,
      kneeBend: 9,
      torsoTwist: 0.5,
      leftArm: [8, 8, 0, 24],
      leftKnee: 0.6,
      rightArm: [9, 9, 0, 8],
      rightKnee: 0.45,
    }),
  ],
  s: [
    8,
    idleStandPose({
      leftArm: [1, 7, 0],
      rightArm: [1, 7, 0],
      leftElbow: 15,
      rightElbow: 17,
    }),
    ,
    7,
  ],
  sOld: [
    8,
    idleStandPose(
      {
        leftArm: [8, 8, 0],
        rightArm: [8, 8, 0],
        leftElbow: 20,
        rightElbow: 18,
        torso: [12, 0, 0],
        head: [-9, 0, 0],
        leftKnee: 9,
        rightKnee: 9,
        leftLeg: [6, 4],
        rightLeg: [4, 4],
      },
      0.6,
    ),
    ,
    8,
  ],
  sPhone: [
    8,
    withHandGrips(
      idleStandPose(
        {
          torso: [3, 0, 0],
          head: [24, 0, 0],
        },
        0.7,
      ),
      phoneGripRight,
    ),
    ,
    8,
  ],
  sText: [
    8,
    withHandGrips(
      idleStandPose(
        {
          torso: [4, 0, 0],
          head: [25, 0, 0],
        },
        0.7,
      ),
      phoneGripRaised,
      phoneGripLeft,
    ),
    ,
    7,
  ],
  sPoc: [
    8,
    withHandGrips(
      idleStandPose({
        torso: [2, 0, 0],
      }),
      pocketGrip,
      mirrorGrip(pocketGrip),
    ),
    ,
    6,
  ],
  sPocJ: [
    8,
    withHandGrips(
      idleStandPose({
        torso: [2, 0, 0],
      }),
      jacketPocketGrip,
      mirrorGrip(jacketPocketGrip),
    ),
    ,
    6,
  ],
  sHun: [
    8,
    withHandGrips(
      idleStandPose(
        {
          torso: [8, 0, 0],
          head: [8, 0, 0],
        },
        0.7,
      ),
      jacketPocketGrip,
      mirrorGrip(jacketPocketGrip),
    ),
    ,
    3,
  ],
  sCross: [
    8,
    withHandGrips(
      idleStandPose({
        torso: [-3, 0, 0],
        head: [2, 0, 0],
      }),
      crossedArmRight,
      crossedArmLeft,
    ),
    ,
    7,
  ],
  sCase: [
    8,
    idleStandPose({
      leftArm: [1, 7, 0],
      rightArm: [1, 8, 0],
      leftElbow: 15,
      rightElbow: 7,
    }),
    ,
    7,
  ],
  sPram: [
    8,
    withHandGrips(
      idleStandPose(
        {
          torso: [5, 0, 0],
          head: [12, 0, 0],
        },
        0.6,
      ),
      pramBarGrip,
      mirrorGrip(pramBarGrip),
      0,
    ),
    ,
    5,
  ],
  sUmb: [8, withHandGrips(idleStandPose({}), chestHoldGrip, 0, 0.0015), , 7],
  sStr: [
    8,
    withHandGrips(
      idleStandPose({
        torso: [4, 0, 0],
      }),
      strapGrip,
      mirrorGrip(strapGrip),
    ),
    ,
    6,
  ],
  sDog: [
    16,
    idleStandPose({
      rightArm: [13, 11, 0],
      rightElbow: 30,
      head: [8, 0, 0],
    }),
    swayBonesLight,
    4,
  ],
  sCart: [
    8,
    withHandGrips(
      idleStandPose(
        {
          torso: [13, 0, 0],
          head: [-9, 0, 0],
          leftKnee: 9,
          rightKnee: 9,
          leftLeg: [6, 4],
          rightLeg: [4, 4],
        },
        0.5,
      ),
      0,
      {
        root: 1,
        handPoint: [0.22, 0.885, -0.15],
        fingerDirection: [0.05, -1, -0.1],
        palmNormal: [0, 0.1, -1],
        elbowDirection: [0.6, 0.1, -1],
      },
      0,
    ),
    ,
    8,
  ],
  talk: [
    24,
    withHandGrips(
      (t: number) => ({
        ...idleStandPose({})(t),
        head: [3 * sinTurns(t * 4), 6 * sinTurns(t), 3 * sinTurns(t * 2)],
        torso: [2, 3 * sinTurns(t * 2), 0],
      }),
      (t: number) => {
        const raise = 0.5 + 0.5 * sinTurns(t * 3);
        const turn = 0.5 + 0.5 * sinTurns(t * 2 + 0.2);
        return {
          handPoint: [-0.17 - 0.05 * turn, 1.1 + 0.1 * raise, 0.24 + 0.07 * raise],
          fingerDirection: [0.35 + 0.2 * turn, 0.15 + 0.45 * raise, 0.85],
          palmNormal: [0.75 - 0.5 * turn, 0.55 - 0.2 * raise, -0.35 * raise],
          elbowDirection: [-0.45, -1, -0.4],
        };
      },
    ),
    ,
    6.5,
  ],
  laugh: [
    24,
    withHandGrips(
      (t: number) => ({
        ...idleStandPose({})(t),
        torso: [7 + 5 * sinTurns(t * 6), 0, 0],
        head: [-9 + 5 * sinTurns(t * 6), 4 * sinTurns(t), 3],
      }),
      0,
      (t: number) => ({
        handPoint: [0.03, 1.13 + 0.01 * sinTurns(t * 6), 0.165],
        fingerDirection: [-0.95, 0.05, 0.1],
        palmNormal: [0, 0.05, -1],
        elbowDirection: [0.7, -1, -0.1],
      }),
    ),
    ,
    5,
  ],
  photo: [
    8,
    withHandGrips(
      idleStandPose(
        {
          torso: [-2, 0, 0],
          head: [-3, 0, 0],
        },
        0.4,
      ),
      cameraGripRight,
      cameraGripLeft,
      0.003,
    ),
    ,
    6,
  ],
  up: [
    8,
    idleStandPose({
      torso: [-6, 0, 0],
      head: [-22, 0, 0],
      leftArm: [2, 7, 0],
      rightArm: [2, 7, 0],
      leftElbow: 16,
      rightElbow: 14,
    }),
    ,
    7,
  ],
  point: [
    8,
    withHandGrips(
      idleStandPose(
        {
          head: [-6, -10, 0],
          torso: [-2, 6, 0],
        },
        0.6,
      ),
      {
        handPoint: [-0.36, 1.52, 0.5],
        fingerDirection: [-0.22, 0.12, 1],
        palmNormal: [0.25, -1, 0.15],
        elbowDirection: [-0.5, -1, 0],
      },
    ),
    ,
    5,
  ],
  fear: [
    8,
    withHandGrips(
      (t: number) => ({
        torso: [-10 + 2 * sinTurns(t * 3), 0, 0],
        head: [4, 0, 0],
        leftLeg: [14, 6],
        rightLeg: [-12, 6],
        leftKnee: 16,
        rightKnee: 20,
      }),
      {
        handPoint: [-0.17, 1.2, 0.27],
        fingerDirection: [0.12, 0.97, 0.2],
        palmNormal: [0.05, -0.2, 1],
        elbowDirection: [-0.6, -1, -0.3],
      },
      {
        handPoint: [0.15, 1.27, 0.3],
        fingerDirection: [-0.12, 0.97, 0.2],
        palmNormal: [-0.05, -0.2, 1],
        elbowDirection: [0.6, -1, -0.3],
      },
    ),
    ,
    0.6,
  ],
  wave: [
    12,
    withHandGrips(idleStandPose({}), (t: number) => ({
      handPoint: [-0.36 + 0.09 * sinTurns(t * 3), 1.8, 0.2],
      fingerDirection: [0.35 * sinTurns(t * 3), 1, 0.05],
      palmNormal: [0, 0, 1],
      elbowDirection: [-1, -0.35, -0.1],
    })),
    ,
    2.4,
  ],
  sit: [8, withHandGrips(idleStandPose(sitUprightPose, 0.2), lapGrip, mirrorGrip(lapGrip), 0), , 7],
  sitPh: [
    8,
    withHandGrips(
      idleStandPose(
        {
          ...sitUprightPose,
          torso: [9, 0, 0],
          head: [23, 0, 0],
        },
        0.2,
      ),
      aimedGrip([-0.05, 1.17, 0.31], eyePoint, [-0.5, -1, -0.1]),
      mirrorGrip(lapGrip),
      0,
    ),
    ,
    7,
  ],
  sitTalk: [
    24,
    withHandGrips(
      (t: number) => ({
        ...sitUprightPose,
        torso: [3, -6 + 4 * sinTurns(t), 0],
        head: [3 * sinTurns(t * 3), -12, 0],
      }),
      (t: number) => {
        const raise = 0.5 + 0.5 * sinTurns(t * 3);
        return {
          handPoint: [-0.19, 1.03 + 0.12 * raise, 0.27 + 0.05 * raise],
          fingerDirection: [0.4, 0.2 + 0.4 * raise, 0.85],
          palmNormal: [0.7, 0.6, -0.3 * raise],
          elbowDirection: [-0.45, -1, -0.3],
        };
      },
      mirrorGrip(lapGrip),
      0,
    ),
    ,
    6,
  ],
  feed: [
    24,
    withHandGrips(
      (t: number) => {
        const reach = Math.max(0, sinTurns(t)) ** 2;
        return {
          ...sitUprightPose,
          torso: [12 + 5 * reach, 0, 0],
          head: [16, 8 * sinTurns(t), 0],
        };
      },
      (t: number) => {
        const reach = Math.max(0, sinTurns(t)) ** 2;
        return {
          handPoint: [-0.1 - 0.12 * reach, 0.99 + 0.1 * reach, 0.25 + 0.23 * reach],
          fingerDirection: [0.5 - 0.4 * reach, -0.1 + 0.2 * reach, 0.85],
          palmNormal: [0.3, 0.9 - 1.5 * reach, -0.1],
          elbowDirection: [-0.6, -1, -0.3],
        };
      },
      {
        handPoint: [0.09, 0.985, 0.235],
        fingerDirection: [-0.75, -0.1, 0.6],
        palmNormal: [0, 1, 0.1],
        elbowDirection: [0.7, -1, -0.2],
      },
      0,
    ),
    ,
    4.5,
  ],
  stair: [
    8,
    withHandGrips(
      idleStandPose(
        {
          ...sitRelaxedPose,
          torso: [15, 0, 0],
          head: [-2, 0, 0],
        },
        0.2,
      ),
      kneeGrip,
      offsetGrip(mirrorGrip(kneeGrip), 0, -0.022, -0.03),
      0,
    ),
    ,
    7,
  ],
  stairPh: [
    8,
    withHandGrips(
      idleStandPose(
        {
          ...sitRelaxedPose,
          torso: [14, 0, 0],
          head: [22, 0, 0],
        },
        0.2,
      ),
      aimedGrip([-0.04, 1.16, 0.33], eyePoint, [-0.5, -1, -0.1]),
      mirrorGrip(lapGrip),
      0,
    ),
    ,
    7,
  ],
  stairTalk: [
    24,
    withHandGrips(
      (t: number) => ({
        ...sitRelaxedPose,
        torso: [9, -6 + 4 * sinTurns(t), 0],
        head: [3 * sinTurns(t * 3), -12, 0],
      }),
      (t: number) => {
        const raise = 0.5 + 0.5 * sinTurns(t * 3);
        return {
          handPoint: [-0.19, 1.03 + 0.12 * raise, 0.27 + 0.05 * raise],
          fingerDirection: [0.4, 0.2 + 0.4 * raise, 0.85],
          palmNormal: [0.7, 0.6, -0.3 * raise],
          elbowDirection: [-0.45, -1, -0.3],
        };
      },
      mirrorGrip(lapGrip),
      0,
    ),
    ,
    6,
  ],
  iceFish: [
    24,
    withHandGrips(
      (t: number) => ({
        ...sitUprightPose,
        torso: [16 + 2 * sinTurns(t), 0, 0],
        head: [18, 6 * sinTurns(t), 0],
      }),
      (t: number) => {
        const jerk = Math.max(0, sinTurns(t * 2)) ** 8;
        return {
          handPoint: [-0.13, 1.04 + 0.1 * jerk, 0.3],
          fingerDirection: [0.35, -0.95, 0.18 + 0.3 * jerk],
          palmNormal: [0.95, 0.35, 0],
          elbowDirection: [-0.5, -1, -0.4],
        };
      },
      mirrorGrip(lapGrip),
      0,
    ),
    ,
    9,
  ],
  fish: [
    24,
    withHandGrips(
      (t: number) => {
        const jerk = Math.max(0, sinTurns(t)) ** 6;
        return {
          ...idleStandPose({})(t),
          torso: [3 - 6 * jerk, 0, 0],
          head: [14, 4 * sinTurns(t), 0],
          leftLeg: [8, 8],
          rightLeg: [-7, 8],
        };
      },
      (t: number) => {
        const jerk = Math.max(0, sinTurns(t)) ** 6;
        return {
          handPoint: [-0.13, 1.1 + 0.08 * jerk, 0.27],
          fingerDirection: [0.15, -0.93 + 0.2 * jerk, 0.36],
          palmNormal: [0.98, 0.15, 0],
          elbowDirection: [-0.5, -1, -0.4],
        };
      },
      (t: number) => ({
        handPoint: [-0.075, 1.215 + 0.11 * Math.max(0, sinTurns(t)) ** 6, 0.5],
        fingerDirection: [-0.35, -0.2, 0.4],
        palmNormal: [-0.1, 1, 0.2],
        elbowDirection: [0.6, -1, -0.1],
      }),
      0,
    ),
    ,
    14,
  ],
} as Record<string, ClipSource> as Record<string, CrowdClip>;

for (const [level, gripX, gripY] of [
  [2, 0.3, 0.815],
  [1, 0.235, 0.83],
  [0, 0.36, 1.27],
] as Vec3[]) {
  for (const side of ['L', 'R']) {
    const grip = heldItemGrip(-gripX, gripY);
    const rightGrip = side == 'R' ? grip : 0;
    const leftGrip = side == 'L' ? mirrorGrip(grip) : 0;
    crowdClips['h' + side + level] = [16, withHandGrips(walkPose({}), rightGrip, leftGrip, 0.004)] as ClipSource as CrowdClip;
    crowdClips['s' + side + level] = [8, withHandGrips(idleStandPose({}), rightGrip, leftGrip), , 6] as ClipSource as CrowdClip;
  }
}

const clipHandUse: Record<string, number[]> = {
  phone: [2],
  sPhone: [2],
  sText: [2],
  sitPh: [2],
  stairPh: [2],
  photo: [2],
  pram: [1, 1],
  sPram: [1, 1],
  cart: [0, 1],
  sCart: [0, 1],
  umb: [1],
  sUmb: [1],
  str: [1, 1],
  sStr: [1, 1],
  dog: [1],
  sDog: [1],
  stick: [1],
  sOld: [1],
  fish: [1, 1],
  iceFish: [1],
  point: [3],
};

for (const clipName in crowdClips) {
  if (/^[hs][LR][012]$/.test(clipName)) {
    clipHandUse[clipName] = clipName[1] == 'R' ? [1] : [0, 1];
  }
}

export const clipHandMasks: Record<string, number> = {};

{
  const rightShapes = [handOptionIds.R0, handOptionIds.R1, handOptionIds.R2, handOptionIds.R3];
  const leftShapes = [handOptionIds.L0, handOptionIds.L1];
  for (const clipName in crowdClips) {
    const hands = clipHandUse[clipName] || [];
    clipHandMasks[clipName] = 2 ** rightShapes[hands[0] || 0] + 2 ** leftShapes[hands[1] || 0];
  }
}

export const allRightHandBits = 2 ** handOptionIds.R0 + 2 ** handOptionIds.R1 + 2 ** handOptionIds.R2 + 2 ** handOptionIds.R3;

let totalPoseFrames = 0;

for (const clipName in crowdClips) {
  const clip = crowdClips[clipName];
  clip.firstFrame = totalPoseFrames;
  clip.period = clip[3] || 0;
  totalPoseFrames += clip[0] + 1;
}

/** запечь матрицы костей всех клипов в текстуру */
export function bakePoseTexture() {
  const textureWidth = peopleConstant22 * 3;
  const texels = new Float32Array(textureWidth * totalPoseFrames * 4);
  const boneMatrices: Matrix4[] = [];
  const identity = new Matrix4();
  const scratch = new Matrix4();
  const combined = new Matrix4();
  const figure = new PosedPerson(
    {
      set(boneIndex: number, matrix: Matrix4) {
        boneMatrices[boneIndex] = matrix;
      },
    },
    {
      x: 0,
      z: 0,
      a: 0,
      height: 1.84,
    },
  );
  const footPoint = new Vector3();
  const writeMatrix = (frame: number, bone: number, matrix: Matrix4) => {
    const elements = matrix.elements;
    for (let row = 0; row < 3; row++) {
      const offset = (frame * textureWidth + bone * 3 + row) * 4;
      texels[offset] = elements[row];
      texels[offset + 1] = elements[row + 4];
      texels[offset + 2] = elements[row + 8];
      texels[offset + 3] = elements[row + 12];
    }
  };
  const rotateAbout = (out: Matrix4, pivot: number[], pitch: number, yaw = 0) =>
    out
      .makeTranslation(pivot[0], pivot[1], pivot[2])
      .multiply(scratch.makeRotationFromEuler(new Euler((pitch * Math.PI) / 180, (yaw * Math.PI) / 180, 0, 'YXZ')))
      .multiply(scratch.makeTranslation(-pivot[0], -pivot[1], -pivot[2]));
  for (const clipName in crowdClips) {
    const clip = crowdClips[clipName];
    const frameCount = clip[0];
    let strideLength = 0;
    let previousFeet: number[][] | null = null;
    for (let i = 0; i <= frameCount; i++) {
      const t = (i % frameCount) / frameCount;
      figure.pose(clip[1](t));
      if (figure.miss > 0.012) {
        clip.miss = Math.max(clip.miss || 0, figure.miss);
      }
      figure.miss = 0;
      for (let bone = 0; bone < 13; bone++) {
        writeMatrix(clip.firstFrame + i, bone, boneMatrices[bone]);
      }
      for (let bone = 13; bone < 20; bone++) {
        writeMatrix(clip.firstFrame + i, bone, identity);
      }
      writeMatrix(clip.firstFrame + i, 20, boneMatrices[13]);
      writeMatrix(clip.firstFrame + i, 21, boneMatrices[14]);
      if (!clip.period) {
        const feet = [11, 12].map((footBone) => [
          Math.min(
            footPoint.set(footBone == 11 ? 0.1 : -0.1, 0, -0.07).applyMatrix4(boneMatrices[footBone]).y,
            footPoint.set(footBone == 11 ? 0.1 : -0.1, 0, 0.18).applyMatrix4(boneMatrices[footBone]).y,
          ),
          footPoint.set(footBone == 11 ? 0.1 : -0.1, 0, 0.06).applyMatrix4(boneMatrices[footBone]).z,
        ]);
        if (previousFeet) {
          const support = feet[0][0] + previousFeet[0][0] < feet[1][0] + previousFeet[1][0] ? 0 : 1;
          strideLength += previousFeet[support][1] - feet[support][1];
        }
        previousFeet = feet;
      }
      if (clip[2]) {
        const dogMatrix = new Matrix4();
        for (const [bone, pitch, lift, , yaw] of clip[2](t)) {
          if (bone == 14) {
            rotateAbout(dogMatrix, [-0.62, 0.3, 0.42], 0, 0);
            dogMatrix.elements[13] += lift;
            writeMatrix(clip.firstFrame + i, 14, dogMatrix);
          } else if (bone == 15) {
            writeMatrix(
              clip.firstFrame + i,
              15,
              combined.copy(dogMatrix).multiply(rotateAbout(identity, [-0.62, 0.42, 0.42 + 0.24], pitch, yaw)),
            );
          } else {
            writeMatrix(
              clip.firstFrame + i,
              bone,
              combined.copy(dogMatrix).multiply(rotateAbout(identity, [-0.62, 0.4, 0.42 + (bone < 18 ? 0.19 : -0.23)], pitch)),
            );
          }
        }
        identity.identity();
      }
    }
    clip.strideLength = strideLength || 1.5;
  }
  const texture = new DataTexture(texels, textureWidth, totalPoseFrames, RGBAFormat, FloatType);
  texture.needsUpdate = true;
  return texture;
}
