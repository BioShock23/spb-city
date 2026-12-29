import { createMesh } from './mesh.js';

const WHITE = [0.62, 0.64, 0.62];
const LID = [0.74, 0.76, 0.74];
const GREEN = [0.02, 0.36, 0.12];
const POLYMER = [0.035, 0.036, 0.04];

/** Ящик с аптечкой: того же размера, что оружейный, белый, с зелёным крестом на крышке и на боках. */
export const buildMedkit = () => {
  const { bar, data } = createMesh();
  bar({ at: [0, 0.14, 0], size: [0.36, 0.28, 0.62], bevel: 0.06, color: WHITE });
  bar({ at: [0, 0.3, 0], size: [0.4, 0.07, 0.66], bevel: 0.2, color: LID });
  for (const z of [-0.25, 0.25]) bar({ at: [0, 0.17, z], size: [0.41, 0.345, 0.035], bevel: 0.05, color: GREEN });
  for (const z of [-0.33, 0.33]) bar({ at: [0, 0.2, z], size: [0.18, 0.03, 0.03], bevel: 0.3, color: POLYMER });
  bar({ at: [0, 0.345, 0], size: [0.3, 0.02, 0.1], bevel: 0.1, color: GREEN });
  bar({ at: [0, 0.345, 0], size: [0.1, 0.021, 0.3], bevel: 0.1, color: GREEN });
  for (const side of [-1, 1]) {
    bar({ at: [side * 0.182, 0.15, 0], size: [0.01, 0.06, 0.18], color: GREEN });
    bar({ at: [side * 0.182, 0.15, 0], size: [0.011, 0.18, 0.06], color: GREEN });
  }
  return data;
};
