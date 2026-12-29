import { wrapAngle } from '../../shared/angles.js';
import { headingOf } from '../../shared/heading.js';
import { clamp } from '../../shared/math.js';
import { approach } from '../../shared/smoothing.js';

const SHOULDERS = 1.42;
const OPENING = 1.1;
const FOLDING = 1.3;
const BEHIND = 3.5;
const TURNING = 5;
const LEANING = 4;
const STEEPEST = 0.7;
const LEAN = 0.65;

const { cos, sin } = Math;

/** Крен по скорости поворота: вправо больше нуля. */
export const bankOf = ({ spin = 0 }) => clamp(spin * LEAN, -STEEPEST, STEEPEST);

/** Парапланы всех, кто летит. Раскрываются после прыжка, а после посадки складываются за спиной. */
export const createGliders = () => {
  const wings = new Map();
  let aboard = new Set();

  const fly = (wing, flyer, dt) => {
    const heading = headingOf(flyer);
    Object.assign(wing, {
      flying: true,
      x: flyer.x,
      y: flyer.y,
      shoulders: flyer.height + SHOULDERS,
      heading: wing.heading + wrapAngle(heading - wing.heading) * approach(dt, TURNING),
      bank: wing.bank + ((flyer.bank ?? bankOf(flyer)) - wing.bank) * approach(dt, LEANING),
      open: flyer.canopy ?? Math.min(1, wing.open + dt / OPENING),
    });
  };

  const fold = (wing, dt) => {
    const left = Math.max(0, wing.open - dt / FOLDING);
    const step = (wing.open - left) * BEHIND;
    Object.assign(wing, { flying: false, open: left, x: wing.x - sin(wing.heading) * step, y: wing.y - cos(wing.heading) * step, shoulders: wing.shoulders - step * 0.8 });
  };

  return {
    /** flyers: все, кто рядом, с режимом. mine: свой номер. Возвращает парапланы, которые сейчас видно. */
    step(flyers, dt, mine) {
      const gliding = new Map(flyers.filter(({ mode, dead }) => mode === 'glide' && !dead).map((flyer) => [flyer.id, flyer]));
      for (const [id, flyer] of gliding) {
        if (!wings.has(id)) wings.set(id, { id, heading: headingOf(flyer), bank: 0, open: Number(!aboard.has(id)) });
        fly(wings.get(id), flyer, dt);
      }
      for (const [id, wing] of wings) {
        if (gliding.has(id)) continue;
        fold(wing, dt);
        if (!wing.open) wings.delete(id);
      }
      aboard = new Set(flyers.filter(({ mode }) => mode === 'plane').map(({ id }) => id));
      return [...wings.values()].map((wing) => ({ ...wing, mine: wing.id === mine && wing.flying }));
    },
  };
};
