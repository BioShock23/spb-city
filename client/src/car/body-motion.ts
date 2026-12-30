import { clamp } from '../shared/math.ts';
import type { Wreck } from './wrecks.ts';

const GRAVITY = 9.81;
/** Место в sway, жёсткость и затухание: клевок, крен, прыжок. */
const SPRINGS = [[0, 85, 5], [2, 85, 5], [4, 150, 8]];

const { abs, cos, hypot, max, min, sign, sin } = Math;
const toward = (value: number, amount: number) => value - sign(value) * min(abs(value), amount);

/** Раскачивает кузов от изменения скорости (jx, jy). */
export const rock = (body: Pick<Wreck, 'yaw' | 'bodySway'>, jx: number, jy: number) => {
  const [s, c] = [sin(body.yaw), cos(body.yaw)];
  const [forward, right] = [jx * s + jy * c, jx * c - jy * s];
  body.bodySway[1] = clamp(body.bodySway[1] - forward * 0.09, -0.7, 0.7);
  body.bodySway[3] = clamp(body.bodySway[3] + right * 0.13, -0.9, 0.9);
  body.bodySway[5] += min(0.5, hypot(forward, right) * 0.05);
};

export const sway = (body: Pick<Wreck, 'bodySway'>, dt: number) => {
  const steps = Math.ceil(dt / 0.02);
  for (let i = 0; i < steps; i++) for (const [at, stiffness, damping] of SPRINGS) {
    body.bodySway[at + 1] -= (body.bodySway[at] * stiffness + body.bodySway[at + 1] * damping) * (dt / steps);
    body.bodySway[at] = clamp(body.bodySway[at] + body.bodySway[at + 1] * (dt / steps), -0.11, 0.11);
  }
};

/** Трение о дорогу: вдоль машина катится, поперёк скребёт резиной. */
export const slideOnRoad = (body: Pick<Wreck, 'yaw' | 'vx' | 'vy' | 'w' | 'grip'>, dt: number, { wet, winter }: { wet: number; winter: number }) => {
  const [s, c] = [sin(body.yaw), cos(body.yaw)];
  const grip = 1 - 0.25 * wet - 0.55 * winter;
  const spin = abs(body.w) * 1.2;
  const total = hypot(body.vx, body.vy) + spin + 0.001;
  const across = body.vx * c - body.vy * s;
  const forward = toward(body.vx * s + body.vy * c, body.grip * 0.36 * GRAVITY * grip * dt);
  const right = toward(across, (0.5 * GRAVITY * grip * dt * max(0.35, abs(across))) / max(0.35, total));
  body.vx = s * forward + c * right;
  body.vy = c * forward - s * right;
  body.w = toward(body.w, ((2.4 * grip * spin) / total + 0.35) * dt);
};

export const fallAsleep = (body: Pick<Wreck, 'awake' | 'vx' | 'vy' | 'w'>, touched: boolean) => {
  body.awake = touched || hypot(body.vx, body.vy) > 0.04 || abs(body.w) > 0.02;
  if (!body.awake) body.vx = body.vy = body.w = 0;
};
