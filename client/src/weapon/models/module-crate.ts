import { createMesh } from './mesh.ts';

const GRAPHITE = [0.07, 0.085, 0.11];
const LID = [0.1, 0.12, 0.15];
const BLUE = [0.03, 0.26, 0.75];
const POLYMER = [0.035, 0.036, 0.04];

/** Ящик с модулем: того же размера, что оружейный, тёмный, с синими обручами. */
export const buildModuleCrate = () => {
  const { bar, data } = createMesh();
  bar({ at: [0, 0.14, 0], size: [0.36, 0.28, 0.62], bevel: 0.06, color: GRAPHITE });
  bar({ at: [0, 0.3, 0], size: [0.4, 0.07, 0.66], bevel: 0.2, color: LID });
  for (const z of [-0.25, 0.25]) bar({ at: [0, 0.17, z], size: [0.41, 0.345, 0.035], bevel: 0.05, color: BLUE });
  for (const z of [-0.33, 0.33]) bar({ at: [0, 0.2, z], size: [0.18, 0.03, 0.03], bevel: 0.3, color: POLYMER });
  for (const side of [-1, 1]) bar({ at: [side * 0.182, 0.15, 0], size: [0.01, 0.1, 0.24], color: BLUE });
  return data;
};
