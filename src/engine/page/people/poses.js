import { gripLibrary, makeWalkPose, namedPoses } from './pose-library.js';

export const {
  L_: mirrorGrip,
  mv: offsetGrip,
  tel: aimedGrip,
  EYE: eyePoint,
  PHR: phoneGripRight,
  PHT: phoneGripRaised,
  THL: phoneGripLeft,
  CAM: cameraGripRight,
  CAML: cameraGripLeft,
  POK: pocketGrip,
  PKJ: jacketPocketGrip,
  STP: strapGrip,
  PRB: pramBarGrip,
  UMB: umbrellaGrip,
  LAP: lapGrip,
  KNE: kneeGrip,
  CRR: crossedArmRight,
  CRL: crossedArmLeft,
  HLD: heldItemGrip,
} = gripLibrary;

export const TAU = Math.PI * 2;

export const sinTurns = (t) => Math.sin(t * TAU);

export const setArmSwing = (pose, left, right, swing, leftSwing = 1, rightSwing = 1) => {
  const swingDegrees = 20 * swing;
  if (left) {
    pose.aL = [left[0] - swingDegrees * leftSwing, left[1], left[2] || 0];
    pose.eL = left[3];
  }
  if (right) {
    pose.aR = [right[0] + swingDegrees * rightSwing, right[1], right[2] || 0];
    pose.eR = right[3];
  }
  return pose;
};

export const walkPose =
  (style = {}) =>
  (t) => {
    const swing = sinTurns(t);
    const pose = makeWalkPose(t, style.a ?? 1);
    pose.tor = [style.lean ?? 3, pose.tor[1] * (style.tw ?? 1), pose.tor[2]];
    pose.head = [style.head ?? -1, pose.head[1], 0];
    if (style.hip) {
      pose.pr *= style.hip;
      pose.py *= 1.25;
    }
    if (style.kn) {
      pose.kL += style.kn;
      pose.kR += style.kn;
    }
    setArmSwing(
      pose,
      style.L || [0, 5, 0, 16],
      style.R || [0, 5, 0, 16],
      swing,
      style.kL ?? (style.L ? 0.1 : 1),
      style.kR ?? (style.R ? 0.1 : 1),
    );
    if (!style.L) {
      pose.eL += 10 * Math.max(0, -swing);
    }
    if (!style.R) {
      pose.eR += 10 * Math.max(0, swing);
    }
    return pose;
  };

export const swayBonesStrong = (t) => [
  [14, 0, 0.012 * sinTurns(t * 2), 0, 2 * sinTurns(t * 2)],
  [15, 4 * sinTurns(t * 2 + 0.2), 0, 0, 0],
  [16, 34 * sinTurns(t)],
  [17, 34 * sinTurns(t + 0.5)],
  [18, 34 * sinTurns(t + 0.55)],
  [19, 34 * sinTurns(t + 0.05)],
];

export const swayBonesLight = (t) => [
  [14, 0, 0.003 * sinTurns(t), 0, 0],
  [15, 14 * sinTurns(t), 0, 0, 24 * sinTurns(t * 2)],
  [16, 0],
  [17, 0],
  [18, 0],
  [19, 0],
];

export const idleStandPose =
  (overrides, amount = 1) =>
  (t) => {
    const sway = sinTurns(t) * amount;
    const base = {
      ...namedPoses.stand,
      ...overrides,
    };
    const torso = base.tor || [0, 0, 0];
    const head = base.head || [0, 0, 0];
    return {
      lL: [2 + 2 * sway, 4],
      lR: [-1 - 2 * sway, 4],
      kL: 4 + 3 * Math.max(0, sway),
      kR: 4 + 3 * Math.max(0, -sway),
      pr: 2.2 * sway,
      px: 0.012 * sway,
      ...base,
      tor: [torso[0] + 0.7 * sinTurns(t * 2 + 0.1), torso[1] + 2 * sway, torso[2] - 1.5 * sway],
      head: [head[0] + 1.5 * sinTurns(t * 2), head[1] + 5 * sinTurns(t + 0.3), head[2]],
    };
  };

export const sitUprightPose = {
  ...namedPoses.sit,
  dy: -0.4,
  lL: [84, 6],
  lR: [84, 6],
  kL: 86,
  kR: 84,
};

export const sitRelaxedPose = {
  ...namedPoses.sit,
  dy: -0.4,
  lL: [92, 8],
  lR: [90, 8],
  kL: 66,
  kR: 70,
};

export const withHandGrips =
  (animation, rightGrip, leftGrip, jitter = 0.004) =>
  (t) => {
    const pose = animation(t);
    const offset = [jitter * 0.6 * sinTurns(t), jitter * sinTurns(t * 2 + 0.15), jitter * 0.6 * sinTurns(t * 2 + 0.4)];
    if (rightGrip) {
      pose.iR = offsetGrip(typeof rightGrip == 'function' ? rightGrip(t) : rightGrip, ...offset);
    }
    if (leftGrip) {
      pose.iL = offsetGrip(typeof leftGrip == 'function' ? leftGrip(t) : leftGrip, ...offset);
    }
    return pose;
  };

export const chestHoldGrip = {
  ...umbrellaGrip,
  root: 1,
  g: [-0.14, 1.175, 0.185],
  f: [0.42, 0.058, 0.9],
  n: [0.89, -0.16, -0.41],
};
