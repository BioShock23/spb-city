import { createMesh } from '../../weapon/models/mesh.ts';

const BLACK = [0.018, 0.021, 0.026];
const TYRE = [0.006, 0.006, 0.008];
const LAMP = [2.2, 2.1, 1.8];
const TAIL = [1.6, 0.05, 0.03];
/** Вместо этого цвета шейдер красит самокат в свой. */
const PAINT = [-1, -1, -1];

const STEM = { from: [0.24, -0.47], to: [1.08, -0.36] };

/** Самокат проката с городских улиц, смотрит в сторону -z. */
export const createScooterMesh = () => {
  const { bar, data } = createMesh();
  const [rise, back] = [STEM.to[0] - STEM.from[0], STEM.to[1] - STEM.from[1]];
  bar({ at: [0, 0.125, 0.05], size: [0.17, 0.05, 0.86], color: PAINT });
  bar({ at: [0, 0.155, 0.05], size: [0.14, 0.012, 0.7], bevel: 0.1, color: BLACK });
  for (const z of [-0.5, 0.5]) bar({ at: [0, 0.1, z], size: [0.2, 0.2, 0.06], bevel: 0.29, yaw: Math.PI / 2, color: TYRE });
  bar({ at: [0, 0.2, -0.425], size: [0.06, 0.05, 0.15], pitch: 0.8, color: PAINT });
  bar({ at: [0, (STEM.from[0] + STEM.to[0]) / 2, (STEM.from[1] + STEM.to[1]) / 2], size: [0.055, 0.055, Math.hypot(rise, back)], pitch: -Math.atan2(rise, back), color: PAINT });
  bar({ at: [0, 1.08, -0.36], size: [0.04, 0.04, 0.5], bevel: 0.3, yaw: Math.PI / 2, color: BLACK });
  bar({ at: [0, 1.09, -0.37], size: [0.1, 0.06, 0.1], color: BLACK });
  bar({ at: [0, 1.0, -0.405], size: [0.05, 0.05, 0.03], color: LAMP });
  bar({ at: [0, 0.22, 0.5], size: [0.09, 0.02, 0.24], pitch: -0.2, color: PAINT });
  bar({ at: [0, 0.2, 0.615], size: [0.06, 0.03, 0.02], color: TAIL });
  return data;
};
