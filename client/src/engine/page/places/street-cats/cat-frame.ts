import { clamp } from '../../../shared/math/scalar.ts';
import { catPoses, catWashPose } from './cat-poses.ts';
import type { LiveCat } from './population.ts';
import type { CatMotion, CatView } from './cat-behavior.ts';

/** переставляет лапы шагом или рысью */
const addGait = (frame: number[], cat: LiveCat, targetPose: number[], dt: number) => {
  const isTrotting = cat.speed > 2;
  cat.gaitPhase += dt * (isTrotting ? 3.4 : 1.1 + cat.speed * 0.9);
  const stride = isTrotting ? 44 : targetPose == catPoses.crouch ? 15 : 22;
  const phase = cat.gaitPhase * 6.283;
  const swingLeg = (joint: number, offset: number) => {
    const wave = Math.sin(phase + offset);
    frame[joint] += wave * stride;
    frame[joint + 1] -= Math.max(0, Math.cos(phase + offset)) * stride * 1.3;
  };
  if (isTrotting) {
    swingLeg(13, 0);
    swingLeg(15, 0.5);
    swingLeg(17, 3.1);
    swingLeg(19, 3.5);
    frame[0] += Math.abs(Math.sin(phase)) * 0.05;
    frame[1] += Math.sin(phase) * 7;
  } else {
    swingLeg(13, 0);
    swingLeg(15, 3.14);
    swingLeg(17, 4.6);
    swingLeg(19, 1.5);
  }
};

/** поза этого кадра: плавный переход к нужной и живые движения поверх */
export function composeCatFrame(cat: LiveCat, { targetPose, poseRate }: CatMotion, { distance, heightDiff, isNoticing }: CatView, dt: number) {
  const { spot } = cat;
  const { kind } = spot;
  const pose = cat.pose;
  for (let i = 0; i < 21; i++) {
    pose[i] += (targetPose[i] - pose[i]) * Math.min(1, dt * poseRate);
  }
  const frame = pose.slice();
  const canTurnHead = kind == 'curl' && cat.state != 'run' ? 0 : 1;
  if (canTurnHead) {
    frame[4] += cat.headYaw * 0.25;
    frame[6] += cat.headYaw * 0.7;
  }
  if (isNoticing && canTurnHead && cat.speed < 0.5) {
    frame[5] += clamp(((heightDiff + 1.5) * 9) / Math.max(distance, 0.8), -10, 34);
  }
  if (targetPose == catWashPose) {
    frame[5] += cat.w! * 9;
    frame[16] += cat.w! * 16;
    frame[15] += cat.w! * 8;
  }
  if (cat.speed > 0.05) {
    addGait(frame, cat, targetPose, dt);
  }
  if (cat.wiggle) {
    frame[4] += cat.wiggle;
    frame[2] += cat.wiggle;
  }
  frame[0] += Math.sin(cat.elapsed * (kind == 'curl' ? 1.5 : 2.2)) * 0.0018;
  frame[12] +=
    Math.sin(cat.elapsed * 1.7 + spot.seed * 9) * (kind == 'curl' ? 6 : 22) * Math.max(0, Math.sin(cat.elapsed * 0.43 + spot.seed * 30));
  if (targetPose == catPoses.hello) {
    frame[8] += Math.sin(cat.elapsed * 2) * 9;
    frame[12] += Math.sin(cat.elapsed * 2.6) * 20;
  }
  return frame;
}
