import { createMesh } from './mesh.ts';

const CANVAS = [0.2, 0.1, 0.035];
const FLAP = [0.28, 0.145, 0.05];
const POCKET = [0.15, 0.075, 0.028];
const STRAP = [0.03, 0.028, 0.026];
const ROLL = [0.09, 0.12, 0.05];
const BUCKLE = [0.75, 0.42, 0.06];

const INSIDE = [0.012, 0.01, 0.009];

/** Рюкзак погибшего: стоит на земле, сверху свёрнутый коврик. open: крышка с ковриком откинута назад. */
export const buildBag = ({ open = false } = {}) => {
  const { bar, data } = createMesh();
  bar({ at: [0, 0.24, 0], size: [0.38, 0.48, 0.24], bevel: 0.22, color: CANVAS });
  if (open) {
    bar({ at: [0, 0.478, 0], size: [0.31, 0.012, 0.18], bevel: 0.1, color: INSIDE });
    bar({ at: [0, 0.4, 0.2], size: [0.4, 0.3, 0.09], bevel: 0.35, pitch: 0.35, color: FLAP });
  } else bar({ at: [0, 0.44, -0.015], size: [0.4, 0.12, 0.29], bevel: 0.35, color: FLAP });
  bar({ at: [0, 0.17, -0.15], size: [0.27, 0.22, 0.09], bevel: 0.2, color: POCKET });
  for (const side of [-1, 1]) {
    bar({ at: [side * 0.215, 0.16, 0], size: [0.07, 0.2, 0.15], bevel: 0.3, color: POCKET });
    bar({ at: [side * 0.1, 0.32, -0.166], size: [0.03, 0.2, 0.012], bevel: 0.1, color: STRAP });
    bar({ at: [side * 0.1, 0.3, -0.176], size: [0.045, 0.035, 0.012], bevel: 0.2, color: BUCKLE });
    bar({ at: [side * 0.1, 0.26, 0.135], size: [0.055, 0.36, 0.03], bevel: 0.3, color: STRAP });
  }
  const roll = open ? [0.31, 0.31] : [0.555, 0];
  bar({ at: [0, ...roll], size: [0.13, 0.13, 0.46], bevel: 0.3, yaw: Math.PI / 2, color: ROLL });
  for (const side of [-1, 1]) bar({ at: [side * 0.13, ...roll], size: [0.14, 0.14, 0.03], bevel: 0.3, yaw: Math.PI / 2, color: STRAP });
  return data;
};
