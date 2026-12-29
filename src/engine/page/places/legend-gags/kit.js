export const legendNoise = (seed) => {
  const hashed = Math.sin(seed * 127.1 + 3.7) * 43758.5;
  return hashed - Math.floor(hashed);
};

export const lyingPose = {
  tilt: -86,
  dy: 0.13,
  aL: [30, 60, 0],
  aR: [30, 60, 0],
  eL: 20,
  eR: 20,
  free: 1,
};

export const handsUpPose = {
  aL: [165, 18, 0],
  aR: [165, 18, 0],
  eL: 12,
  eR: 12,
  head: [-14, 0, 0],
};
