import { clamp, mix } from '../shared/math.js';
import { smooth } from '../shared/smoothing.js';
import { SHADER } from './reticle-shader.js';

export { mix, SHADER };

export const VIEWS = {
  pistol: { sight: [0, 0.0475, 0.028], window: [0.0062, 0.0042], distance: 0.14, time: 0.16, zoom: 0.18, spread: 0.2, kick: 0.24, reticle: { size: 0.0022, dot: 0.3, ring: 0 } },
  rifle: { sight: [0, 0.079, 0.02], window: [0.0105, 0.0095], distance: 0.15, time: 0.2, zoom: 0.32, spread: 0.2, kick: 0.4, reticle: { size: 0.0044, dot: 0.12, ring: 1 } },
  shotgun: { sight: [0, 0.0635, 0.082], window: [0.0062, 0.0042], distance: 0.14, time: 0.22, zoom: 0.18, spread: 1, kick: 0.4, reticle: { size: 0.0022, dot: 0.3, ring: 0 } },
  beretta: { sight: [0, 0.0475, 0.0125], window: [0.0063, 0.004], distance: 0.14, time: 0.17, zoom: 0.2, spread: 0.2, kick: 0.24, reticle: { size: 0.0022, dot: 0.3, ring: 0 } },
  mp9: { sight: [0, 0.0609, 0.0125], window: [0.007, 0.007], distance: 0.11, time: 0.16, zoom: 0.24, spread: 0.25, kick: 0.4, reticle: { size: 0.0022, dot: 0.3, ring: 0 } },
  apc9: { sight: [0, 0.0725, 0.05], window: [0.0095, 0.0075], distance: 0.14, time: 0.18, zoom: 0.28, spread: 0.22, kick: 0.4, reticle: { size: 0.0042, dot: 0.12, ring: 1 } },
  scar: { sight: [0, 0.0996, 0.0987], window: [0.0095, 0.0095], distance: 0.055, time: 0.27, zoom: 0.6, spread: 0.15, kick: 0.3, lens: { radius: 0.0147, etched: false } },
  aa12: { sight: [0, 0.1038, 0.044], window: [0.0065, 0.0045], distance: 0.15, time: 0.27, zoom: 0.18, spread: 1, kick: 0.4, reticle: { size: 0.0024, dot: 0.3, ring: 0 } },
  mrad: { sight: [0, 0.0921, 0.2115], window: [0.011, 0.011], distance: 0.055, time: 0.34, zoom: 0.82, spread: 0.1, kick: 0.3, lens: { radius: 0.0185, etched: true } },
  barrett: { sight: [0, 0.0969, 0.2745], window: [0.012, 0.012], distance: 0.065, time: 0.42, zoom: 0.8, spread: 0.1, kick: 0.3, lens: { radius: 0.0225, etched: true } },
};
export const WALK = 0.6;

export const createAim = () => {
  let progress = 0;
  return {
    step: (view, wanted, dt) => (progress = clamp(progress + (wanted ? dt : -dt) / view.time, 0, 1)),
    reset: () => (progress = 0),
    get value() {
      return smooth(progress);
    },
  };
};

export const eyePlace = ({ sight: [x, y, z], distance }) => [-x, -y, -distance - z];

export const reticleAt = ({ window: [width, height] }, center, forward, aim) => {
  if (forward[2] > -0.5) return null;
  const far = center[2] / forward[2];
  const shiftOn = (axis, limit) => clamp((forward[axis] * far - center[axis]) * aim, -limit, limit);
  return [center[0] + shiftOn(0, width), center[1] + shiftOn(1, height), center[2]];
};
