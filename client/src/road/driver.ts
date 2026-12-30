import { wrapAngle } from '../shared/angles.ts';
import { clamp } from '../shared/math.ts';
import { cornerSpeed, walkPath } from './driver/path.ts';
import type { RoadSpot } from './roads/nearby.ts';
import type { PathPoint } from './roads/route.ts';

export { dodge } from './driver/dodge.ts';
export { cornerSpeed, walkPath };

const POWER = 7.5;
const BRAKES = 11;
const GRIP = 11;
const RADIUS = 4.4;
const HOLD = 7;
const AXLES = [1.4, -1.4];

const { abs, atan2, cos, exp, hypot, max, min, sign, sin } = Math;

/** куда целиться и с какой скоростью ехать; yaw: каким курсом встать */
export interface Order {
  aim: number[];
  speed: number;
  back?: boolean;
  yaw?: number | null;
}

/** машина, которую ведут по дороге */
export interface Driven {
  x: number;
  y: number;
  yaw: number;
  vx: number;
  vy: number;
  w: number;
}

type FindRoad = (x: number, y: number) => RoadSpot | null;

/** ось, которая съехала с дороги, и куда её тянуть */
interface StrayAxle extends RoadSpot {
  offset: number;
  inward: number[];
}

export const speeds = ({ vx, vy, yaw }: Pick<Driven, 'vx' | 'vy' | 'yaw'>) => {
  const [s, c] = [sin(yaw), cos(yaw)];
  return { along: vx * s + vy * c, across: vx * c - vy * s };
};

/** Куда целиться и как быстро ехать, чтобы держаться пути со смещением offset. */
export const follow = (body: Driven, points: PathPoint[], offset: number, ceiling: number): Order => {
  const { along } = speeds(body);
  const reach = clamp(4.5 + abs(along) * 0.45, 6, 22);
  const { place, way } = walkPath(points, reach);
  const aim = [place[0] + way[1] * offset, place[1] - way[0] * offset];
  return { aim, speed: min(ceiling, cornerSpeed(points)) };
};

/** Новая скорость машины после кадра за рулём. push и lean: как её качнуло вперёд и вбок. */
export const drive = (body: Driven, { aim, speed, back = false, yaw = null }: Order, dt: number) => {
  const { along, across } = speeds(body);
  const [dx, dy] = [aim[0] - body.x, aim[1] - body.y];
  const turn = wrapAngle((yaw ?? atan2(dx, dy)) - body.yaw);
  const wanted = back ? -4.5 : abs(turn) > 1.3 ? min(speed, 5.5) : speed;
  const limit = wanted * along < 0 || abs(wanted) < abs(along) ? BRAKES : POWER * clamp(1.25 - abs(along) / 60, 0.4, 1);
  const next = along + clamp(wanted - along, -limit * dt, limit * dt);
  const reach = max(5, hypot(dx, dy));
  const bend = abs(turn) > 1.4 || back || yaw !== null ? sign(turn) / RADIUS : (2 * sin(turn)) / reach;
  const rate = min(abs(next) / RADIUS, GRIP / max(3, abs(next)));
  const spin = clamp(abs(next) * clamp(bend, -1 / RADIUS, 1 / RADIUS), -rate, rate);
  const w = body.w + (spin - body.w) * (1 - exp(-dt * HOLD));
  const slide = across * exp(-dt * 4.5);
  const heading = body.yaw + w * dt * 0.5;
  const [s, c] = [sin(heading), cos(heading)];
  return { vx: s * next + c * slide, vy: c * next - s * slide, w, push: (next - along) / max(dt, 0.004), lean: spin * next };
};

const axleOffRoad = (body: Driven, nearest: FindRoad, dt: number) => {
  let worst: StrayAxle | null = null;
  for (const offset of AXLES) {
    const [x, y] = [body.x + sin(body.yaw) * offset + body.vx * dt, body.y + cos(body.yaw) * offset + body.vy * dt];
    const found = nearest(x, y);
    if (found && found.outside > 0 && (!worst || found.outside > worst.outside)) worst = { ...found, offset, inward: [(found.place[0] - x) / found.away, (found.place[1] - y) / found.away] };
  }
  return worst;
};

/** Возвращает на дорогу ту ось, которая съехала дальше. Null, если обе на дороге. */
export const keepOnRoad = (body: Driven, nearest: FindRoad, dt: number) => {
  const worst = axleOffRoad(body, nearest, dt);
  if (!worst) return null;
  const { inward, outside, offset } = worst;
  const moving = body.vx * inward[0] + body.vy * inward[1];
  const pull = max(0, min(5, outside * 6) - moving);
  const right = [cos(body.yaw), -sin(body.yaw)];
  return {
    vx: body.vx + inward[0] * pull,
    vy: body.vy + inward[1] * pull,
    w: body.w + clamp((inward[0] * right[0] + inward[1] * right[1]) * sign(offset) * min(1, outside + 0.3) * 6 * dt, -0.3, 0.3),
  };
};
