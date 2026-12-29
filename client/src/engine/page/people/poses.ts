// @ts-nocheck
import { gripLibrary, makeWalkPose, namedPoses } from './pose-library.ts';

export const {
  mirrorGrip,
  shiftGrip: offsetGrip,
  phoneGripAt: aimedGrip,
  eyePoint,
  phoneReadGrip: phoneGripRight,
  phoneTwoHandGrip: phoneGripRaised,
  phoneThumbGrip: phoneGripLeft,
  cameraGripRight,
  cameraGripLeft,
  pocketGrip,
  jacketPocketGrip,
  strapGrip,
  pramBarGrip,
  umbrellaGrip,
  lapGrip,
  kneeGrip,
  crossedArmRight,
  crossedArmLeft,
  makeHandleGrip: heldItemGrip,
} = gripLibrary;

export const TAU = Math.PI * 2;

export const sinTurns = (t: number) => Math.sin(t * TAU);

export const setArmSwing = (pose, left, right, swing: number, leftSwing = 1, rightSwing = 1) => {
  const swingDegrees = 20 * swing;
  if (left) {
    pose.leftArm = [left[0] - swingDegrees * leftSwing, left[1], left[2] || 0];
    pose.leftElbow = left[3];
  }
  if (right) {
    pose.rightArm = [right[0] + swingDegrees * rightSwing, right[1], right[2] || 0];
    pose.rightElbow = right[3];
  }
  return pose;
};

export const walkPose =
  (style = {}) =>
  (t: number) => {
    const swing = sinTurns(t);
    const pose = makeWalkPose(t, style.a ?? 1);
    pose.torso = [style.lean ?? 3, pose.torso[1] * (style.torsoTwist ?? 1), pose.torso[2]];
    pose.head = [style.head ?? -1, pose.head[1], 0];
    if (style.hip) {
      pose.pelvisRoll *= style.hip;
      pose.pelvisYaw *= 1.25;
    }
    if (style.kneeBend) {
      pose.leftKnee += style.kneeBend;
      pose.rightKnee += style.kneeBend;
    }
    setArmSwing(
      pose,
      style.leftArm || [0, 5, 0, 16],
      style.rightArm || [0, 5, 0, 16],
      swing,
      style.leftKnee ?? (style.leftArm ? 0.1 : 1),
      style.rightKnee ?? (style.rightArm ? 0.1 : 1),
    );
    if (!style.leftArm) {
      pose.leftElbow += 10 * Math.max(0, -swing);
    }
    if (!style.rightArm) {
      pose.rightElbow += 10 * Math.max(0, swing);
    }
    return pose;
  };

export const swayBonesStrong = (t: number) => [
  [14, 0, 0.012 * sinTurns(t * 2), 0, 2 * sinTurns(t * 2)],
  [15, 4 * sinTurns(t * 2 + 0.2), 0, 0, 0],
  [16, 34 * sinTurns(t)],
  [17, 34 * sinTurns(t + 0.5)],
  [18, 34 * sinTurns(t + 0.55)],
  [19, 34 * sinTurns(t + 0.05)],
];

export const swayBonesLight = (t: number) => [
  [14, 0, 0.003 * sinTurns(t), 0, 0],
  [15, 14 * sinTurns(t), 0, 0, 24 * sinTurns(t * 2)],
  [16, 0],
  [17, 0],
  [18, 0],
  [19, 0],
];

export const idleStandPose =
  (overrides, amount = 1) =>
  (t: number) => {
    const sway = sinTurns(t) * amount;
    const base = {
      ...namedPoses.stand,
      ...overrides,
    };
    const torso = base.torso || [0, 0, 0];
    const head = base.head || [0, 0, 0];
    return {
      leftLeg: [2 + 2 * sway, 4],
      rightLeg: [-1 - 2 * sway, 4],
      leftKnee: 4 + 3 * Math.max(0, sway),
      rightKnee: 4 + 3 * Math.max(0, -sway),
      pelvisRoll: 2.2 * sway,
      pelvisShift: 0.012 * sway,
      ...base,
      torso: [torso[0] + 0.7 * sinTurns(t * 2 + 0.1), torso[1] + 2 * sway, torso[2] - 1.5 * sway],
      head: [head[0] + 1.5 * sinTurns(t * 2), head[1] + 5 * sinTurns(t + 0.3), head[2]],
    };
  };

export const sitUprightPose = {
  ...namedPoses.sit,
  dy: -0.4,
  leftLeg: [84, 6],
  rightLeg: [84, 6],
  leftKnee: 86,
  rightKnee: 84,
};

export const sitRelaxedPose = {
  ...namedPoses.sit,
  dy: -0.4,
  leftLeg: [92, 8],
  rightLeg: [90, 8],
  leftKnee: 66,
  rightKnee: 70,
};

export const withHandGrips =
  (animation, rightGrip, leftGrip?, jitter = 0.004) =>
  (t: number) => {
    const pose = animation(t);
    const offset = [jitter * 0.6 * sinTurns(t), jitter * sinTurns(t * 2 + 0.15), jitter * 0.6 * sinTurns(t * 2 + 0.4)];
    if (rightGrip) {
      pose.rightGrip = offsetGrip(typeof rightGrip == 'function' ? rightGrip(t) : rightGrip, ...offset);
    }
    if (leftGrip) {
      pose.leftGrip = offsetGrip(typeof leftGrip == 'function' ? leftGrip(t) : leftGrip, ...offset);
    }
    return pose;
  };

export const chestHoldGrip = {
  ...umbrellaGrip,
  root: 1,
  handPoint: [-0.14, 1.175, 0.185],
  fingerDirection: [0.42, 0.058, 0.9],
  palmNormal: [0.89, -0.16, -0.41],
};
