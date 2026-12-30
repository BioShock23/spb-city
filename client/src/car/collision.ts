import { clamp } from '../shared/math.ts';

/** тело при ударе: место, скорость, вращение и масса */
export interface Solid {
  x: number;
  y: number;
  vx: number;
  vy: number;
  w: number;
  mass: number;
}

interface Approached {
  body?: unknown;
  cell?: unknown;
  speed?: number;
  yaw?: number;
  vx?: number;
  vy?: number;
}

const RESTITUTION = 0.3;
const SCRAPE = 0.35;
const SPIN_RESISTANCE = 1.3;
const HALF = { length: 2.2, width: 0.95 };
const MARGIN = 0.3;

export const WALL = { x: 0, y: 0, vx: 0, vy: 0, w: 0, mass: Infinity };
/** Для столкновений кузов: четыре круга по длине. */
export const CIRCLES = { offsets: [1.38, 0.46, -0.46, -1.38], radius: 0.84 };

const { abs, cos, sign, sin } = Math;

const turningArm = (body: Solid, px: number, py: number, nx: number, ny: number) => (body.mass === Infinity ? 0 : (py - body.y) * nx - (px - body.x) * ny);
const pointVelocity = (body: Solid, px: number, py: number) => [body.vx + body.w * (py - body.y), body.vy - body.w * (px - body.x)];
const response = (body: Solid, arm: number) => (1 + (arm * arm) / SPIN_RESISTANCE) / body.mass;

const push = (body: Solid, jx: number, jy: number, px: number, py: number) => {
  if (body.mass === Infinity) return;
  body.vx += jx / body.mass;
  body.vy += jy / body.mass;
  body.w += turningArm(body, px, py, jx, jy) / (body.mass * SPIN_RESISTANCE);
};

/** Удар двух тел в точке (px, py), нормаль смотрит от second к first. Возвращает скорость сближения, 0, если они расходятся. */
export const collide = (first: Solid, second: Solid, nx: number, ny: number, px: number, py: number) => {
  const [va, vb] = [pointVelocity(first, px, py), pointVelocity(second, px, py)];
  const [dx, dy] = [va[0] - vb[0], va[1] - vb[1]];
  const closing = -(dx * nx + dy * ny);
  if (closing <= 0) return 0;
  const along = (x: number, y: number) => response(first, turningArm(first, px, py, x, y)) + response(second, turningArm(second, px, py, x, y));
  const [tx, ty] = [-ny, nx];
  const impulse = ((1 + (closing > 1 ? RESTITUTION : 0)) * closing) / along(nx, ny);
  const drag = clamp(-(dx * tx + dy * ty) / along(tx, ty), -SCRAPE * impulse, SCRAPE * impulse);
  const [jx, jy] = [nx * impulse + tx * drag, ny * impulse + ty * drag];
  push(first, jx, jy, px, py);
  push(second, -jx, -jy, px, py);
  return closing;
};

/** Скорость сближения с машиной, которая ещё может ехать по правилам движения, а не как тело. */
export const closingSpeed = (car: Approached, vx: number, vy: number, nx: number, ny: number) => {
  const speed = car.body || car.cell ? 0 : car.speed ?? 0;
  const yaw = car.yaw ?? 0;
  return -((vx - (car.vx ?? sin(yaw) * speed)) * nx + (vy - (car.vy ?? cos(yaw) * speed)) * ny);
};

/** Ближайшая точка снаружи машины для пешехода, null, если он и так не внутри. */
export const stepOutside = (body: { x: number; y: number; yaw: number }, x: number, y: number) => {
  const [dx, dy] = [x - body.x, y - body.y];
  if (dx * dx + dy * dy > 9) return null;
  const [s, c] = [sin(body.yaw), cos(body.yaw)];
  const [forward, right] = [dx * s + dy * c, dx * c - dy * s];
  const [length, width] = [HALF.length + MARGIN - abs(forward), HALF.width + MARGIN - abs(right)];
  if (length <= 0 || width <= 0) return null;
  const [f, r] = length < width ? [forward + sign(forward || 1) * length, right] : [forward, right + sign(right || 1) * width];
  return [body.x + s * f + c * r, body.y + c * f - s * r];
};
