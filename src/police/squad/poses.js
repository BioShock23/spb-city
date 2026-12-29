import { legs, STILL, walkPose } from '../../shared/walk-pose.js';

export { walkPose };

export const aimPose = ({ phase, pace, pitch, kick }) => {
  const stance = pace < STILL ? { lL: [14, 7], lR: [-12, 7], kL: 14, kR: 8 } : legs(phase, pace);
  const lift = 88 + pitch + kick * 9;
  return {
    ...stance, tor: [4, 0, 0], head: [-pitch * 0.6, 0, 0],
    aR: [lift, -17, 0], eR: 3, aL: [lift - 3, -30, 0], eL: 9,
  };
};
