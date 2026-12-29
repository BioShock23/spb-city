import { DataTexture, Euler, FloatType, Matrix4, RGBAFormat, Vector3 } from 'three';
import { peopleConstant22 } from './mesh-builder.js';
import { handOptionIds } from './body.js';
import { makeWalkPose } from './pose-library.js';
import { PosedPerson } from './figure.js';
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
} from './poses.js';

/** все анимации прохожих: походки, стояние, сидение, действия */
export const crowdClips = {
  w: [16, walkPose()],
  wf: [
    16,
    walkPose({
      a: 0.94,
      hip: 2.2,
      tw: 1.2,
      L: [-2, 8, 0, 15],
      R: [-2, 8, 0, 15],
      kL: 0.9,
      kR: 0.9,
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
      kn: 9,
      tw: 0.6,
      L: [8, 8, 0, 24],
      R: [8, 8, 0, 24],
      kL: 0.6,
      kR: 0.6,
    }),
  ],
  brisk: [
    16,
    walkPose({
      a: 1.1,
      lean: 5,
      tw: 1.3,
      L: [0, 6, 0, 24],
      R: [0, 6, 0, 24],
      kL: 1.3,
      kR: 1.3,
    }),
  ],
  poc: [
    16,
    withHandGrips(
      walkPose({
        lean: 4,
        head: 3,
        tw: 0.7,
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
        tw: 0.7,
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
        tw: 0.5,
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
        tw: 0.45,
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
        tw: 0.3,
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
        kn: 7,
        tw: 0.4,
      }),
      0,
      {
        root: 1,
        g: [0.22, 0.885, -0.15],
        f: [0.05, -1, -0.1],
        n: [0, 0.1, -1],
        e: [0.6, 0.1, -1],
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
        tw: 0.2,
        L: [1, 5, 0, 13],
        kL: 0.42,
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
        tw: 0.6,
      }),
      strapGrip,
      mirrorGrip(strapGrip),
      0,
    ),
  ],
  dog: [
    16,
    walkPose({
      R: [13, 11, 0, 30],
      kR: 0.2,
      lean: 1,
    }),
    swayBonesStrong,
  ],
  case: [
    16,
    walkPose({
      R: [0, 7, 0, 7],
      kR: 0.3,
      a: 1.03,
      lean: 3,
    }),
  ],
  run: [
    14,
    (t) => {
      const swing = sinTurns(t);
      const pose = makeWalkPose(t, 1.35);
      pose.tor = [11, 10 * swing, 0];
      pose.kL += 22;
      pose.kR += 22;
      return setArmSwing(pose, [-4, 10, 0, 88], [-4, 10, 0, 88], swing, 1.7, 1.7);
    },
  ],
  stick: [
    16,
    walkPose({
      a: 0.6,
      lean: 14,
      head: -12,
      kn: 9,
      tw: 0.5,
      L: [8, 8, 0, 24],
      kL: 0.6,
      R: [9, 9, 0, 8],
      kR: 0.45,
    }),
  ],
  s: [
    8,
    idleStandPose({
      aL: [1, 7, 0],
      aR: [1, 7, 0],
      eL: 15,
      eR: 17,
    }),
    ,
    7,
  ],
  sOld: [
    8,
    idleStandPose(
      {
        aL: [8, 8, 0],
        aR: [8, 8, 0],
        eL: 20,
        eR: 18,
        tor: [12, 0, 0],
        head: [-9, 0, 0],
        kL: 9,
        kR: 9,
        lL: [6, 4],
        lR: [4, 4],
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
          tor: [3, 0, 0],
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
          tor: [4, 0, 0],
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
        tor: [2, 0, 0],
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
        tor: [2, 0, 0],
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
          tor: [8, 0, 0],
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
        tor: [-3, 0, 0],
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
      aL: [1, 7, 0],
      aR: [1, 8, 0],
      eL: 15,
      eR: 7,
    }),
    ,
    7,
  ],
  sPram: [
    8,
    withHandGrips(
      idleStandPose(
        {
          tor: [5, 0, 0],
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
        tor: [4, 0, 0],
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
      aR: [13, 11, 0],
      eR: 30,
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
          tor: [13, 0, 0],
          head: [-9, 0, 0],
          kL: 9,
          kR: 9,
          lL: [6, 4],
          lR: [4, 4],
        },
        0.5,
      ),
      0,
      {
        root: 1,
        g: [0.22, 0.885, -0.15],
        f: [0.05, -1, -0.1],
        n: [0, 0.1, -1],
        e: [0.6, 0.1, -1],
      },
      0,
    ),
    ,
    8,
  ],
  talk: [
    24,
    withHandGrips(
      (t) => ({
        ...idleStandPose({})(t),
        head: [3 * sinTurns(t * 4), 6 * sinTurns(t), 3 * sinTurns(t * 2)],
        tor: [2, 3 * sinTurns(t * 2), 0],
      }),
      (t) => {
        const raise = 0.5 + 0.5 * sinTurns(t * 3);
        const turn = 0.5 + 0.5 * sinTurns(t * 2 + 0.2);
        return {
          g: [-0.17 - 0.05 * turn, 1.1 + 0.1 * raise, 0.24 + 0.07 * raise],
          f: [0.35 + 0.2 * turn, 0.15 + 0.45 * raise, 0.85],
          n: [0.75 - 0.5 * turn, 0.55 - 0.2 * raise, -0.35 * raise],
          e: [-0.45, -1, -0.4],
        };
      },
    ),
    ,
    6.5,
  ],
  laugh: [
    24,
    withHandGrips(
      (t) => ({
        ...idleStandPose({})(t),
        tor: [7 + 5 * sinTurns(t * 6), 0, 0],
        head: [-9 + 5 * sinTurns(t * 6), 4 * sinTurns(t), 3],
      }),
      0,
      (t) => ({
        g: [0.03, 1.13 + 0.01 * sinTurns(t * 6), 0.165],
        f: [-0.95, 0.05, 0.1],
        n: [0, 0.05, -1],
        e: [0.7, -1, -0.1],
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
          tor: [-2, 0, 0],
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
      tor: [-6, 0, 0],
      head: [-22, 0, 0],
      aL: [2, 7, 0],
      aR: [2, 7, 0],
      eL: 16,
      eR: 14,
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
          tor: [-2, 6, 0],
        },
        0.6,
      ),
      {
        g: [-0.36, 1.52, 0.5],
        f: [-0.22, 0.12, 1],
        n: [0.25, -1, 0.15],
        e: [-0.5, -1, 0],
      },
    ),
    ,
    5,
  ],
  fear: [
    8,
    withHandGrips(
      (t) => ({
        tor: [-10 + 2 * sinTurns(t * 3), 0, 0],
        head: [4, 0, 0],
        lL: [14, 6],
        lR: [-12, 6],
        kL: 16,
        kR: 20,
      }),
      {
        g: [-0.17, 1.2, 0.27],
        f: [0.12, 0.97, 0.2],
        n: [0.05, -0.2, 1],
        e: [-0.6, -1, -0.3],
      },
      {
        g: [0.15, 1.27, 0.3],
        f: [-0.12, 0.97, 0.2],
        n: [-0.05, -0.2, 1],
        e: [0.6, -1, -0.3],
      },
    ),
    ,
    0.6,
  ],
  wave: [
    12,
    withHandGrips(idleStandPose({}), (t) => ({
      g: [-0.36 + 0.09 * sinTurns(t * 3), 1.8, 0.2],
      f: [0.35 * sinTurns(t * 3), 1, 0.05],
      n: [0, 0, 1],
      e: [-1, -0.35, -0.1],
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
          tor: [9, 0, 0],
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
      (t) => ({
        ...sitUprightPose,
        tor: [3, -6 + 4 * sinTurns(t), 0],
        head: [3 * sinTurns(t * 3), -12, 0],
      }),
      (t) => {
        const raise = 0.5 + 0.5 * sinTurns(t * 3);
        return {
          g: [-0.19, 1.03 + 0.12 * raise, 0.27 + 0.05 * raise],
          f: [0.4, 0.2 + 0.4 * raise, 0.85],
          n: [0.7, 0.6, -0.3 * raise],
          e: [-0.45, -1, -0.3],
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
      (t) => {
        const reach = Math.max(0, sinTurns(t)) ** 2;
        return {
          ...sitUprightPose,
          tor: [12 + 5 * reach, 0, 0],
          head: [16, 8 * sinTurns(t), 0],
        };
      },
      (t) => {
        const reach = Math.max(0, sinTurns(t)) ** 2;
        return {
          g: [-0.1 - 0.12 * reach, 0.99 + 0.1 * reach, 0.25 + 0.23 * reach],
          f: [0.5 - 0.4 * reach, -0.1 + 0.2 * reach, 0.85],
          n: [0.3, 0.9 - 1.5 * reach, -0.1],
          e: [-0.6, -1, -0.3],
        };
      },
      {
        g: [0.09, 0.985, 0.235],
        f: [-0.75, -0.1, 0.6],
        n: [0, 1, 0.1],
        e: [0.7, -1, -0.2],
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
          tor: [15, 0, 0],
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
          tor: [14, 0, 0],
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
      (t) => ({
        ...sitRelaxedPose,
        tor: [9, -6 + 4 * sinTurns(t), 0],
        head: [3 * sinTurns(t * 3), -12, 0],
      }),
      (t) => {
        const raise = 0.5 + 0.5 * sinTurns(t * 3);
        return {
          g: [-0.19, 1.03 + 0.12 * raise, 0.27 + 0.05 * raise],
          f: [0.4, 0.2 + 0.4 * raise, 0.85],
          n: [0.7, 0.6, -0.3 * raise],
          e: [-0.45, -1, -0.3],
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
      (t) => ({
        ...sitUprightPose,
        tor: [16 + 2 * sinTurns(t), 0, 0],
        head: [18, 6 * sinTurns(t), 0],
      }),
      (t) => {
        const jerk = Math.max(0, sinTurns(t * 2)) ** 8;
        return {
          g: [-0.13, 1.04 + 0.1 * jerk, 0.3],
          f: [0.35, -0.95, 0.18 + 0.3 * jerk],
          n: [0.95, 0.35, 0],
          e: [-0.5, -1, -0.4],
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
      (t) => {
        const jerk = Math.max(0, sinTurns(t)) ** 6;
        return {
          ...idleStandPose({})(t),
          tor: [3 - 6 * jerk, 0, 0],
          head: [14, 4 * sinTurns(t), 0],
          lL: [8, 8],
          lR: [-7, 8],
        };
      },
      (t) => {
        const jerk = Math.max(0, sinTurns(t)) ** 6;
        return {
          g: [-0.13, 1.1 + 0.08 * jerk, 0.27],
          f: [0.15, -0.93 + 0.2 * jerk, 0.36],
          n: [0.98, 0.15, 0],
          e: [-0.5, -1, -0.4],
        };
      },
      (t) => ({
        g: [-0.075, 1.215 + 0.11 * Math.max(0, sinTurns(t)) ** 6, 0.5],
        f: [-0.35, -0.2, 0.4],
        n: [-0.1, 1, 0.2],
        e: [0.6, -1, -0.1],
      }),
      0,
    ),
    ,
    14,
  ],
};

for (const [level, gripX, gripY] of [
  [2, 0.3, 0.815],
  [1, 0.235, 0.83],
  [0, 0.36, 1.27],
]) {
  for (const side of ['L', 'R']) {
    const grip = heldItemGrip(-gripX, gripY);
    const rightGrip = side == 'R' ? grip : 0;
    const leftGrip = side == 'L' ? mirrorGrip(grip) : 0;
    crowdClips['h' + side + level] = [16, withHandGrips(walkPose({}), rightGrip, leftGrip, 0.004)];
    crowdClips['s' + side + level] = [8, withHandGrips(idleStandPose({}), rightGrip, leftGrip), , 6];
  }
}

const clipHandUse = {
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

export const clipHandMasks = {};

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
  clip.o = totalPoseFrames;
  clip.P = clip[3] || 0;
  totalPoseFrames += clip[0] + 1;
}

/** запечь матрицы костей всех клипов в текстуру */
export function bakePoseTexture() {
  const textureWidth = peopleConstant22 * 3;
  const texels = new Float32Array(textureWidth * totalPoseFrames * 4);
  const boneMatrices = [];
  const identity = new Matrix4();
  const scratch = new Matrix4();
  const combined = new Matrix4();
  const figure = new PosedPerson(
    {
      set(boneIndex, matrix) {
        boneMatrices[boneIndex] = matrix;
      },
    },
    {
      x: 0,
      z: 0,
      a: 0,
      h: 1.84,
    },
  );
  const footPoint = new Vector3();
  const writeMatrix = (frame, bone, matrix) => {
    const elements = matrix.elements;
    for (let row = 0; row < 3; row++) {
      const offset = (frame * textureWidth + bone * 3 + row) * 4;
      texels[offset] = elements[row];
      texels[offset + 1] = elements[row + 4];
      texels[offset + 2] = elements[row + 8];
      texels[offset + 3] = elements[row + 12];
    }
  };
  const rotateAbout = (out, pivot, pitch, yaw = 0) =>
    out
      .makeTranslation(pivot[0], pivot[1], pivot[2])
      .multiply(scratch.makeRotationFromEuler(new Euler((pitch * Math.PI) / 180, (yaw * Math.PI) / 180, 0, 'YXZ')))
      .multiply(scratch.makeTranslation(-pivot[0], -pivot[1], -pivot[2]));
  for (const clipName in crowdClips) {
    const clip = crowdClips[clipName];
    const frameCount = clip[0];
    let strideLength = 0;
    let previousFeet = null;
    for (let i = 0; i <= frameCount; i++) {
      const t = (i % frameCount) / frameCount;
      figure.pose(clip[1](t));
      if (figure.miss > 0.012) {
        clip.miss = Math.max(clip.miss || 0, figure.miss);
      }
      figure.miss = 0;
      for (let bone = 0; bone < 13; bone++) {
        writeMatrix(clip.o + i, bone, boneMatrices[bone]);
      }
      for (let bone = 13; bone < 20; bone++) {
        writeMatrix(clip.o + i, bone, identity);
      }
      writeMatrix(clip.o + i, 20, boneMatrices[13]);
      writeMatrix(clip.o + i, 21, boneMatrices[14]);
      if (!clip.P) {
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
            writeMatrix(clip.o + i, 14, dogMatrix);
          } else if (bone == 15) {
            writeMatrix(clip.o + i, 15, combined.copy(dogMatrix).multiply(rotateAbout(identity, [-0.62, 0.42, 0.42 + 0.24], pitch, yaw)));
          } else {
            writeMatrix(
              clip.o + i,
              bone,
              combined.copy(dogMatrix).multiply(rotateAbout(identity, [-0.62, 0.4, 0.42 + (bone < 18 ? 0.19 : -0.23)], pitch)),
            );
          }
        }
        identity.identity();
      }
    }
    clip.D = strideLength || 1.5;
  }
  const texture = new DataTexture(texels, textureWidth, totalPoseFrames, RGBAFormat, FloatType);
  texture.needsUpdate = true;
  return texture;
}
