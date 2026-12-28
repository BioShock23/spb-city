import { clamp, mix } from '../shared/math.js';
import { SHADER } from './reticle-shader.js';

export { mix, SHADER };

export const VIEWS = {
  pistol: { sight: [0, 0.0475, 0.028], window: [0.0062, 0.0042], distance: 0.14, time: 0.16, zoom: 0.18, spread: 0.2, kick: 0.24, reticle: { size: 0.0022, dot: 0.3, ring: 0 } },
  rifle: { sight: [0, 0.079, 0.02], window: [0.0105, 0.0095], distance: 0.15, time: 0.2, zoom: 0.32, spread: 0.2, kick: 0.4, reticle: { size: 0.0044, dot: 0.12, ring: 1 } },
  shotgun: { sight: [0, 0.0635, 0.082], window: [0.0062, 0.0042], distance: 0.14, time: 0.22, zoom: 0.18, spread: 1, kick: 0.4, reticle: { size: 0.0022, dot: 0.3, ring: 0 } },
};
export const WALK = 0.6;

const smooth = (value) => value * value * (3 - 2 * value);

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
