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
  /** путь самолёта: место рядом с ним лучше */
  flight?: Flight;
  /** ящики с оружием: садиться лучше к ним */
  crates?: Point[];
}

type Faller = Pick<Bot, 'x' | 'y' | 'height' | 'yaw' | 'drop'>;

const CANDIDATES = 7;
const TRIES = 40;
const ROOM = 4;
/** Как близко к ящику садиться и сколько места оставить другим. */
const BESIDE: [from: number, to: number] = [4, 14];
const ELBOW = 35;
const CRATES = 25;
const SPEED = 14;
const TURN = 1.3;
const SINK = { least: 2.5, most: 10, final: 7.6 };
const APPROACH = 30;
const NEAR = 14;
const ORBIT = 3;
const ORBIT_SPEED = 1.4;
const FIRST = 1200;
const LAST = 700;
/** Падение без купола, как у игрока: вниз, вперёд и как быстро воздух разворачивает тело. */
const FALL = { sink: 46, along: 34, ahead: 38, push: 20, grip: 1.1, gather: 0.9 };
/** Купол гасит скорость падения. */
const BRAKING = 2.2;
/** Сколько метров под куполом пролетает вперёд за метр спуска, с запасом. */
const GLIDING = 1.5;
/** Дальше от пути самолёта падением уже не долететь. */
const FALL_REACH = 260;

const closest = (spot: Point, others: Point[]) => others.reduce((least: number, other) => Math.min(least, Math.hypot(spot.x - other.x, spot.y - other.y)), Infinity);

const isNearRoute = (spot: Point, { x, y, vx, vy }: Flight) => Math.abs((spot.x - x) * vy - (spot.y - y) * vx) / (Math.hypot(vx, vy) || 1) < FALL_REACH;

/** Место у ящика, к которому больше никто не летит, или null. */
export const chooseSpotByCrate = ({ circle, taken, ground, chance, share = 0.85, flight, crates = [] }: LandingSearch): Point | null => {
  const free = crates.filter((crate) => Math.hypot(crate.x - circle.x, crate.y - circle.y) < circle.radius * share && (!flight || isNearRoute(crate, flight)) && closest(crate, taken) > ELBOW);
  for (let i = 0; i < CRATES && free.length; i++) {
    const [crate] = free.splice(Math.floor(chance.between(0, free.length - 0.001)), 1);
    for (let turn = 0; turn < 8; turn++) {
      const away = chance.between(...BESIDE);
      const spot = { x: crate.x + Math.sin((turn * Math.PI) / 4) * away, y: crate.y + Math.cos((turn * Math.PI) / 4) * away };
      if (ground.isWide(spot.x, spot.y, ROOM) && ground.isConnected(spot.x, spot.y)) return spot;
    }
  }
  return null;
};

/** Куда приземлиться: из нескольких свободных мест самое далёкое от чужих. */
export const chooseSpot = ({ circle, taken, ground, chance, share = 0.85, flight }: LandingSearch): Point | null => {
  const found: Point[] = [];
  for (let i = 0; i < TRIES && found.length < CANDIDATES; i++) {
    const spot = chance.inside(circle, share);
    if (flight && !isNearRoute(spot, flight)) continue;
    if (ground.isWide(spot.x, spot.y, ROOM) && ground.isConnected(spot.x, spot.y)) found.push(spot);
  }
  return found.reduce<Point | null>((best, spot) => (!best || closest(spot, taken) > closest(best, taken) ? spot : best), null);
};

/** Когда прыгать, чтобы долететь: около ближайшей к месту точки пути, у каждого по-своему. */
export const jumpMoment = ({ x, y, vx, vy, since, until }: Flight, spot: Point, chance: Chance) => {
  const speed = vx * vx + vy * vy || 1;
  const abeam = since + (((spot.x - x) * vx + (spot.y - y) * vy) / speed) * 1000;
  return clamp(abeam + chance.between(-6000, 500), since + FIRST + chance.between(0, 1500), until - LAST - chance.between(0, 800));
};

/** С какой высоты раскрыть купол: пониже, но чтобы хватило долететь до места. */
export const openingHeight = (away: number, boldness: number) => Math.max(95 - boldness * 45, 45 + away / GLIDING);

/** Один шаг падения к месту. Возвращает true, когда пора раскрывать купол. */
export const fall = (bot: Faller, spot: Point, ground: number, boldness: number, dt: number) => {
  const drop = (bot.drop ??= { sink: 0, vx: Math.sin(bot.yaw) * FALL.push, vy: Math.cos(bot.yaw) * FALL.push });
  const [dx, dy] = [spot.x - bot.x, spot.y - bot.y];
  const away = Math.hypot(dx, dy);
  const speed = Math.min(FALL.ahead, away * 0.6);
  const [turned, gathered] = [1 - Math.exp(-dt * FALL.grip), 1 - Math.exp(-dt * FALL.gather)];
  drop.vx += ((dx / (away || 1)) * speed - drop.vx) * turned;
  drop.vy += ((dy / (away || 1)) * speed - drop.vy) * turned;
  drop.sink += (FALL.sink + (FALL.along - FALL.sink) * (speed / FALL.ahead) - drop.sink) * gathered;
  if (away > 5) bot.yaw = wrapAngle(bot.yaw + clamp(wrapAngle(Math.atan2(dx, dy) - bot.yaw), -TURN * 2 * dt, TURN * 2 * dt));
  Object.assign(bot, { x: bot.x + drop.vx * dt, y: bot.y + drop.vy * dt, height: Math.max(ground + 1, bot.height - drop.sink * dt) });
  return bot.height - ground < openingHeight(Math.hypot(spot.x - bot.x, spot.y - bot.y), boldness);
};

/** Один шаг под парапланом: сначала к месту, над ним по спирали вниз. Возвращает true, когда бот сел. */
export const glide = (bot: Faller & Pick<Bot, 'orbit'>, spot: Point, ground: number, dt: number) => {
  const [dx, dy] = [spot.x - bot.x, spot.y - bot.y];
  const away = Math.hypot(dx, dy);
  const above = bot.height - ground;
  const { drop } = bot;
  if (drop) {
    drop.sink *= Math.exp(-dt * BRAKING);
    bot.height = Math.max(ground + 0.1, bot.height - drop.sink * dt);
    if (drop.sink < 1) bot.drop = undefined;
  }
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
