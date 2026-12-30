import { wrapAngle } from '../../shared/angles.ts';
import { clamp } from '../../shared/math.ts';
import type { Circle, Flight } from '../../net/protocol.ts';
import type { Bot } from './bot.ts';
import type { Chance } from './chance.ts';
import type { Ground, Point } from './ground.ts';

interface LandingSearch {
  circle: Circle;
  /** места, которые уже выбрали другие */
  taken: Point[];
  ground: Ground;
  chance: Chance;
  /** какую долю радиуса круга занять */
  share?: number;
}

const CANDIDATES = 7;
const TRIES = 40;
const ROOM = 4;
const SPEED = 14;
const TURN = 1.3;
const SINK = { least: 2.5, most: 10, final: 6.5 };
const APPROACH = 30;
const NEAR = 14;
const ORBIT = 3;
const ORBIT_SPEED = 1.4;
const FIRST = 1200;
const LAST = 700;

const closest = (spot: Point, others: Point[]) => others.reduce((least: number, other) => Math.min(least, Math.hypot(spot.x - other.x, spot.y - other.y)), Infinity);

/** Куда приземлиться: из нескольких свободных мест самое далёкое от чужих. */
export const chooseSpot = ({ circle, taken, ground, chance, share = 0.85 }: LandingSearch) => {
  const found: Point[] = [];
  for (let i = 0; i < TRIES && found.length < CANDIDATES; i++) {
    const spot = chance.inside(circle, share);
    if (ground.isWide(spot.x, spot.y, ROOM) && ground.isConnected(spot.x, spot.y)) found.push(spot);
  }
  return found.reduce<Point | null>((best, spot) => (!best || closest(spot, taken) > closest(best, taken) ? spot : best), null);
};

/** Когда прыгать, чтобы долететь: около ближайшей к месту точки пути, у каждого по-своему. */
export const jumpMoment = ({ x, y, vx, vy, since, until }: Flight, spot: Point, chance: Chance) => {
  const speed = vx * vx + vy * vy || 1;
  const abeam = since + (((spot.x - x) * vx + (spot.y - y) * vy) / speed) * 1000;
  return clamp(abeam + chance.between(-7000, 2500), since + FIRST + chance.between(0, 1500), until - LAST - chance.between(0, 800));
};

/** Один шаг под парапланом: сначала к месту, над ним по спирали вниз. Возвращает true, когда бот сел. */
export const glide = (bot: Pick<Bot, 'x' | 'y' | 'height' | 'yaw' | 'orbit'>, spot: Point, ground: number, dt: number) => {
  const [dx, dy] = [spot.x - bot.x, spot.y - bot.y];
  const away = Math.hypot(dx, dy);
  const above = bot.height - ground;
  if (away > NEAR) {
    const turn = wrapAngle(Math.atan2(dx, dy) - bot.yaw);
    bot.yaw = wrapAngle(bot.yaw + clamp(turn, -TURN * dt, TURN * dt));
    bot.x += Math.sin(bot.yaw) * SPEED * dt;
    bot.y += Math.cos(bot.yaw) * SPEED * dt;
    bot.height -= clamp((above - APPROACH) / (away / SPEED), above > APPROACH ? SINK.least : 0.6, SINK.most) * dt;
  } else {
    bot.orbit = (bot.orbit ?? bot.yaw) + ORBIT_SPEED * dt;
    const wide = ORBIT * clamp(above / 12, 0.1, 1);
    const [x, y] = [spot.x + Math.sin(bot.orbit) * wide, spot.y + Math.cos(bot.orbit) * wide];
    const share = Math.min(1, (SPEED * 0.6 * dt) / (Math.hypot(x - bot.x, y - bot.y) || 1));
    bot.x += (x - bot.x) * share;
    bot.y += (y - bot.y) * share;
    bot.yaw = wrapAngle(bot.yaw + clamp(wrapAngle(bot.orbit + Math.PI / 2 - bot.yaw), -TURN * 2 * dt, TURN * 2 * dt));
    bot.height -= SINK.final * dt;
  }
  if (bot.height > ground) return false;
  bot.height = ground;
  return true;
};
