import { legs, STILL } from './walk-pose.ts';
import type { Gait } from './walk-pose.ts';

/** шаг и прицел: наклон ствола в градусах, отдача от 0 до 1 */
export interface Aim extends Gait {
  pitch: number;
  kick: number;
}

export const aimPose = ({ phase, pace, pitch, kick }: Aim) => {
  const stance = pace < STILL ? { leftLeg: [14, 7], rightLeg: [-12, 7], leftKnee: 14, rightKnee: 8 } : legs(phase, pace);
  const lift = 88 + pitch + kick * 9;
  return {
    ...stance, torso: [4, 0, 0], head: [-pitch * 0.6, 0, 0],
    rightArm: [lift, -17, 0], rightElbow: 3, leftArm: [lift - 3, -30, 0], leftElbow: 9,
  };
};
