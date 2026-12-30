import { clamp } from './math.ts';

/** фаза шага в радианах и скорость, м/с */
export interface Gait {
  phase: number;
  pace: number;
}

export const STILL = 0.1;

const bend = (value: number) => Math.max(0, value);
const runShare = (pace: number) => clamp((pace - 1.6) / 3, 0, 1);

export const legs = (phase: number, pace: number) => {
  const run = runShare(pace);
  const swing = pace < STILL ? 0 : 20 + 20 * run;
  const lift = pace < STILL ? 0 : 26 + 52 * run;
  const [s, c] = [Math.sin(phase), Math.cos(phase)];
  return { leftLeg: [swing * s + 6 * run, 3], rightLeg: [-swing * s + 6 * run, 3], leftKnee: 6 + lift * bend(c), rightKnee: 6 + lift * bend(-c) };
};

export const walkPose = ({ phase, pace }: Gait) => {
  const run = runShare(pace);
  const swing = pace < STILL ? 0 : (18 + 26 * run) * Math.sin(phase);
  return { ...legs(phase, pace), leftArm: [-swing, 7, 0], rightArm: [swing * 0.8 + 6 * run, 9, 0], leftElbow: 14 + 66 * run, rightElbow: 14 + 60 * run, torso: [9 * run, 0, 0], head: [-6 * run, 0, 0] };
};
