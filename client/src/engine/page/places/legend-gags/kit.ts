// @ts-nocheck
export const legendNoise = (seed: number) => {
  const hashed = Math.sin(seed * 127.1 + 3.7) * 43758.5;
  return hashed - Math.floor(hashed);
};

export const lyingPose = {
  tilt: -86,
  dy: 0.13,
  leftArm: [30, 60, 0],
  rightArm: [30, 60, 0],
  leftElbow: 20,
  rightElbow: 20,
  free: 1,
};

export const handsUpPose = {
  leftArm: [165, 18, 0],
  rightArm: [165, 18, 0],
  leftElbow: 12,
  rightElbow: 12,
  head: [-14, 0, 0],
};
