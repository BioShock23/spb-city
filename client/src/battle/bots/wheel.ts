import { clamp } from '../../shared/math.ts';
import { dodge, drive, follow, keepOnRoad, speeds } from '../../road/driver.ts';
import { UNREACHABLE } from '../../road/roads/route.ts';
import type { Game } from '../../engine/page/boot/startup/game-object.ts';
import type { Obstacle } from '../../road/driver/dodge.ts';
import type { Roads } from '../../road/roads.ts';
import type { Route } from '../../road/roads/route.ts';
import type { Bot } from './bot.ts';
import type { Point } from './ground.ts';

/** бот за рулём */
export interface Ride {
  vx: number;
  vy: number;
  w: number;
  /** куда посчитан маршрут */
  goal: Point | null;
  route: Route | null;
  /** смещение от оси улицы */
  offset: number;
  /** уже выехал со стоянки на дорогу */
  started: boolean;
  stuck: number;
  /** секунд ещё сдавать назад */
  back: number;
  /** сколько раз сдавал назад и всё ещё не уехал */
  tries: number;
  /** где застрял в последний раз */
  jam: Point | null;
  /** останавливается, чтобы выйти */
  halts: boolean;
}

/** чем кончился шаг: едет, пора выходить или дальше не проехать */
export type Leg = 'driving' | 'arrived' | 'stuck';

interface WheelParts {
  game: Pick<Game, 'ground' | 'isInsideBuilding'>;
  roads: Roads;
}

const LANE = 1.7;
const SPEED = { calm: 13, bold: 8 };
const BRAKES = 6;
const SPARE = 5;
const CLOSE = 12;
const AHEAD = 38;
const WEAVE = 4;
const LONGEST = 1800;
const LONGEST_STEP = 0.05;
const STEP_UP = 1;
const STANDING = 1.5;
const STUCK = 0.9;
const REVERSE = 1.3;
const TRIES = 2;
const ESCAPED = 15;
const BODY = { length: 4.3, width: 1.9 };

const { abs, cos, hypot, max, min, sin, sqrt } = Math;

export const createRide = ({ vx = 0, vy = 0 } = {}): Ride => ({ vx, vy, w: 0, goal: null, route: null, offset: LANE, started: false, stuck: 0, back: 0, tries: 0, jam: null, halts: false });

/** Ведёт машину бота по улицам к его цели. */
export const createWheel = ({ game, roads }: WheelParts) => {
  const routeOf = (ride: Ride, goal: Point) => {
    if (ride.goal?.x !== goal.x || ride.goal.y !== goal.y) Object.assign(ride, { goal: { x: goal.x, y: goal.y }, route: roads.lead(goal.x, goal.y, LONGEST) });
    return ride.route;
  };

  const orderFor = (bot: Bot, ride: Ride, obstacles: Obstacle[], dt: number) => {
    const here = roads.nearest(bot.x, bot.y, 2);
    const route = bot.goal && routeOf(ride, bot.goal);
    const left = here && route ? roads.distance(route, here) : UNREACHABLE;
    if (left >= UNREACHABLE) return null;
    const { clean } = here!.part;
    const points = roads.path(route!, here!, [sin(bot.yaw), cos(bot.yaw)]);
    const offset = dodge(points, obstacles, AHEAD, clean, min(LANE, clean), ride.offset);
    ride.offset += clamp(offset - ride.offset, -WEAVE * dt, WEAVE * dt);
    const ceiling = min(SPEED.calm + SPEED.bold * bot.character.boldness, 2 + sqrt(2 * BRAKES * max(0, left - SPARE)));
    return { left, order: follow({ ...ride, x: bot.x, y: bot.y, yaw: bot.yaw }, points, ride.offset, ceiling), outside: here!.outside };
  };

  /** Застрявшая машина сдаёт назад, а если не помогает, её бросают. */
  const escape = (bot: Bot, ride: Ride, speed: number, wanted: number, dt: number) => {
    if (ride.back > 0) {
      ride.back -= dt;
      return true;
    }
    ride.stuck = speed < 0.8 && wanted > 2 ? ride.stuck + dt : max(0, ride.stuck - dt * 2);
    if (ride.jam && hypot(bot.x - ride.jam.x, bot.y - ride.jam.y) > ESCAPED) Object.assign(ride, { tries: 0, jam: null });
    if (ride.stuck > STUCK) Object.assign(ride, { stuck: 0, back: REVERSE, tries: ride.tries + 1, jam: { x: bot.x, y: bot.y } });
    return false;
  };

  /** Встретится ли кузов с другой машиной. Отъезжать от неё можно всегда. */
  const isBlocked = (bot: Bot, x: number, y: number, cars: Point[]) => {
    const [s, c] = [sin(bot.yaw), cos(bot.yaw)];
    return cars.some((car) => {
      const [dx, dy] = [car.x - x, car.y - y];
      return abs(dx * s + dy * c) < BODY.length && abs(dx * c - dy * s) < BODY.width && hypot(dx, dy) < hypot(car.x - bot.x, car.y - bot.y);
    });
  };

  const move = (bot: Bot, ride: Ride, dt: number, cars: Point[]) => {
    const [x, y] = [bot.x + ride.vx * dt, bot.y + ride.vy * dt];
    const height = game.ground(x, y, bot.height + STEP_UP);
    if (height === null || abs(height - bot.height) > STEP_UP || game.isInsideBuilding(x, y) || isBlocked(bot, x, y, cars)) {
      Object.assign(ride, { vx: 0, vy: 0, w: 0 });
      return;
    }
    Object.assign(bot, { x, y, height, yaw: bot.yaw + ride.w * dt });
  };

  const step = (bot: Bot, ride: Ride, dt: number, obstacles: Obstacle[], cars: Point[]): Leg => {
    const found = orderFor(bot, ride, obstacles, dt);
    if (!found || ride.tries > TRIES) ride.halts = true;
    const body = { ...ride, x: bot.x, y: bot.y, yaw: bot.yaw };
    const speed = abs(speeds(body).along);
    const near = found && (found.left < SPARE || hypot(bot.goal!.x - bot.x, bot.goal!.y - bot.y) < CLOSE);
    if ((ride.halts || near) && speed < STANDING) return found && ride.tries <= TRIES ? 'arrived' : 'stuck';
    const order = ride.halts || near ? { aim: [bot.x + sin(bot.yaw) * 9, bot.y + cos(bot.yaw) * 9], speed: 0 } : found!.order;
    const back = escape(bot, ride, speed, order.speed, dt);
    const { vx, vy, w } = drive(body, { ...order, back }, dt);
    Object.assign(ride, { vx, vy, w });
    ride.started ||= Boolean(found && found.outside <= 0);
    if (ride.started) Object.assign(ride, keepOnRoad({ ...body, vx, vy, w }, (px, py) => roads.nearest(px, py), dt));
    move(bot, ride, dt, cars);
    return 'driving';
  };

  return {
    /** obstacles: что объезжать, cars: сквозь кого не проехать. */
    step(bot: Bot, ride: Ride, dt: number, obstacles: Obstacle[], cars: Point[]): Leg {
      for (let left = dt; left > 0; left -= LONGEST_STEP) {
        const leg = step(bot, ride, min(left, LONGEST_STEP), obstacles, cars);
        if (leg !== 'driving') return leg;
      }
      return 'driving';
    },
  };
};
