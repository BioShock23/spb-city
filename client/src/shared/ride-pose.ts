const LEGS = { leftLeg: [16, 4], leftKnee: 14, rightLeg: [-12, 6], rightKnee: 12 };

const onBar = (side: number) => ({
  root: 1 as const,
  handPoint: [0.21 * side, 0.94, 0.42],
  fingerDirection: [0.1 * side, -0.35, 1],
  palmNormal: [0, -1, -0.35],
  elbowDirection: [0.7 * side, -0.6, -0.3],
});

/** Едет на самокате: руки на руле, одна нога впереди. pitch: куда смотрит, в градусах. */
export const ridePose = (pitch: number) => ({
  ...LEGS,
  torso: [6, 0, 0],
  head: [-6 - pitch * 0.6, 0, 0],
  leftArm: [52, 8, 0],
  rightArm: [52, 8, 0],
  leftElbow: 34,
  rightElbow: 34,
  leftGrip: onBar(1),
  rightGrip: onBar(-1),
});
