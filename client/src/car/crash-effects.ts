import type { Particles } from '../engine/page/render/particles.ts';
import type { Wreck } from './wrecks.ts';

const SMOKING_DAMAGE = 9;

const { cos, min, round, sin } = Math;

/** Осколки, искры и пыль в точке удара. */
export const throwWreckage = (particles: Particles | null | undefined, px: number, py: number, height: number, vx: number, vy: number, strength: number) => {
  if (!particles || strength < 2) return;
  const power = min(1, strength / 14);
  const [x, y, z] = [px, height + 0.55, -py];
  particles.emit(round(14 + 60 * power), x, y, z, vx * 0.35, 1.6 + 2 * power, -vy * 0.35, 1.5 + 3 * power, 0.032, 1.1, 9.8, 0.72, 0.82, 0.88, 0.9);
  if (strength > 4) particles.emit(round(45 * power), x, y - 0.1, z, vx * 0.5, 1.2, -vy * 0.5, 2.5 + 3 * power, 0.02, 0.45, 6, 4, 1.9, 0.5, 1);
  particles.emit(round(3 + 6 * power), x, y - 0.3, z, vx * 0.15, 0.5, -vy * 0.15, 0.7, 0.35, 0.9, -0.3, 0.42, 0.4, 0.38, 0.1);
};

export const smokeFromHood = (particles: Particles | null | undefined, body: Wreck, dt: number) => {
  if (body.damage < SMOKING_DAMAGE) return;
  body.smoke += dt * 9;
  for (; body.smoke > 1; body.smoke--) {
    const [x, z] = [body.x + sin(body.yaw) * 1.6, -(body.y + cos(body.yaw) * 1.6)];
    particles?.emit(1, x, body.z + 1.05, z, 0.15, 0.9, 0.1, 0.35, 0.3 + Math.random() * 0.3, 1.6, -0.5, 0.5, 0.5, 0.5, 0.06);
  }
};

export const flashHazards = (body: Wreck, now: number) => {
  if (body.driver) body.lit = 1 + (now % 760 < 380 ? 6 : 0);
};
