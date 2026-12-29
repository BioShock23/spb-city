// @ts-nocheck
import { mixPose } from './mix-pose.ts';
import { lerp } from './smoothing.ts';

const { cos, max, sin } = Math;

/** Полуприсед: одна нога впереди, на ходу они меняются. */
const crouchLegs = ({ phase, pace }) => {
  const step = Math.min(1, pace / 1.2);
  const [s, c] = [sin(phase) * step, cos(phase) * step];
  return {
    leftLeg: [lerp(86, 64, step) + 24 * s, 7], leftKnee: 88 + 22 * max(0, c),
    rightLeg: [lerp(24, 46, step) - 24 * s, 8], rightKnee: 104 + 22 * max(0, -c),
  };
};

const SLIDE = { leftLeg: [79, 5], leftKnee: 4, rightLeg: [114, 14], rightKnee: 148 };
const LEAN = { crouch: 15, slide: -28 };

/** Наклоняет корпус, а руки и голову оставляет направленными туда же. */
const leaning = ({ leftArm, rightArm, head }, lean: number) => ({
  torso: [lean, 0, 0],
  head: [head[0] - lean * 0.7, head[1], head[2]],
  leftArm: [leftArm[0] + lean, leftArm[1], leftArm[2]],
  rightArm: [rightArm[0] + lean, rightArm[1], rightArm[2]],
});

/** Опускает стоящую позу в присед и подкат. crouched и sliding от 0 до 1. */
export const lowPose = (pose, { phase = 0, pace = 0, crouched = 0, sliding = 0 }) => {
  if (crouched < 0.01 && sliding < 0.01) return pose;
  const low = mixPose(pose, { ...crouchLegs({ phase, pace }), ...leaning(pose, LEAN.crouch) }, crouched);
  return sliding < 0.01 ? low : mixPose(low, { ...SLIDE, ...leaning(pose, LEAN.slide) }, sliding);
};
