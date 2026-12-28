import { clamp } from '../../shared/math.js';

const STILL = 0.1;

const bend = (value) => Math.max(0, value);
const runShare = (pace) => clamp((pace - 1.6) / 3, 0, 1);

const legs = (phase, pace) => {
  const run = runShare(pace);
  const swing = pace < STILL ? 0 : 20 + 20 * run;
  const lift = pace < STILL ? 0 : 26 + 52 * run;
  const [s, c] = [Math.sin(phase), Math.cos(phase)];
  return { lL: [swing * s + 6 * run, 3], lR: [-swing * s + 6 * run, 3], kL: 6 + lift * bend(c), kR: 6 + lift * bend(-c) };
};

export const walkPose = ({ phase, pace }) => {
  const run = runShare(pace);
  const swing = pace < STILL ? 0 : (18 + 26 * run) * Math.sin(phase);
  return { ...legs(phase, pace), aL: [-swing, 7, 0], aR: [swing * 0.8 + 6 * run, 9, 0], eL: 14 + 66 * run, eR: 14 + 60 * run, tor: [9 * run, 0, 0], head: [-6 * run, 0, 0] };
};

export const aimPose = ({ phase, pace, pitch, kick }) => {
  const stance = pace < STILL ? { lL: [14, 7], lR: [-12, 7], kL: 14, kR: 8 } : legs(phase, pace);
  const lift = 88 + pitch + kick * 9;
  return {
    ...stance, tor: [4, 0, 0], head: [-pitch * 0.6, 0, 0],
    aR: [lift, -17, 0], eR: 3, aL: [lift - 3, -30, 0], eL: 9,
  };
};
