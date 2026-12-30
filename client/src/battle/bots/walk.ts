import { wrapAngle } from '../../shared/angles.ts';
import type { Game } from '../../engine/page/boot/startup/game-object.ts';
import type { Parked } from '../../net/protocol.ts';
import type { Bot } from './bot.ts';
import type { Ground, Point } from './ground.ts';

export type Walk = ReturnType<typeof createWalk>;

interface WalkParts {
  ground: Ground;
  slide: Game['collideWithParkedCars'];
  cars: () => Parked[];
}

const TURNS = [0, 0.5, -0.5, 1, -1, 1.6, -1.6, 2.3, -2.3];
const TURN_SPEED = 7;
const PASSED = 1;
const REACHED = 0.15;
const PERSONAL = 1.7;
const PUSH = 1.4;
const CAR = 2.4;
const CLIMB = 12;
const WEDGED = 0.6;

export const turnTo = (bot: Pick<Bot, 'yaw'>, yaw: number, dt: number, speed = TURN_SPEED) => {
  const turn = wrapAngle(yaw - bot.yaw);
  bot.yaw = wrapAngle(bot.yaw + Math.sign(turn) * Math.min(Math.abs(turn), speed * dt));
  return Math.abs(turn);
};

export const headingTo = (from: Point, to: Point) => Math.atan2(to.x - from.x, to.y - from.y);

/** Ходьба бота: ground отвечает, где можно пройти, cars список машин боя. */
export const createWalk = ({ ground, slide, cars }: WalkParts) => {
  const isBlocked = (bot: Bot, x: number, y: number) => {
    if (!ground.isOpen(x, y) && ground.isOpen(bot.x, bot.y)) return true;
    return cars().some((car) => Math.hypot(car.x - x, car.y - y) < CAR && Math.hypot(car.x - bot.x, car.y - bot.y) > Math.hypot(car.x - x, car.y - y));
  };

  const place = (bot: Bot, x: number, y: number, dt: number) => {
    const height = ground.heightAt(x, y, bot.height);
    if (height === null) return false;
    Object.assign(bot, { x, y, height: Math.abs(height - bot.height) < 0.02 ? height : bot.height + (height - bot.height) * Math.min(1, dt * CLIMB) });
    return true;
  };

  /** Угол дома бывает уже клетки карты, и бот в него упирается. Застрявший идёт по карте, не глядя на стены: сквозь дом она не пустит. */
  const move = (bot: Bot, x: number, y: number) => (bot.stuck > WEDGED && ground.isClear(bot, { x, y }) ? [x, y] : slide(bot.x, bot.y, x, y));

  /** Шаг к точке. Возвращает направление шага или null, если идти некуда. */
  const stepTo = (bot: Bot, point: Point, pace: number, dt: number) => {
    const away = Math.hypot(point.x - bot.x, point.y - bot.y);
    const length = Math.min(pace * dt, away);
    if (length < 0.001) return null;
    const heading = headingTo(bot, point);
    for (const turn of TURNS) {
      const way = heading + turn * bot.side;
      const [x, y] = move(bot, bot.x + Math.sin(way) * length, bot.y + Math.cos(way) * length);
      if (isBlocked(bot, x, y) || !place(bot, x, y, dt)) continue;
      return way;
    }
    return null;
  };

  /** Угол можно срезать, только если дальше прямая дорога, иначе надо дойти до самой точки. */
  const isPassed = (bot: Bot, [point, next]: Point[]) => {
    const away = Math.hypot(point.x - bot.x, point.y - bot.y);
    return away < REACHED || (away < PASSED && (!next || ground.isClear(bot, next)));
  };

  return {
    stepTo,
    /** Идёт по списку точек. Возвращает направление шага или null, когда стоит. */
    follow(bot: Bot, pace: number, dt: number) {
      const { path } = bot;
      while (path.length && isPassed(bot, path)) path.shift();
      if (!path.length) return null;
      const [point] = path;
      if (bot.leg?.point !== point) bot.leg = { point, best: Infinity };
      const way = stepTo(bot, point, pace, dt);
      const away = Math.hypot(point.x - bot.x, point.y - bot.y);
      bot.stuck = away < bot.leg.best ? Math.max(0, bot.stuck - dt * 2) : bot.stuck + dt;
      bot.leg.best = Math.min(bot.leg.best, away);
      return way;
    },
    keepApart(bot: Bot, others: Bot[], dt: number) {
      for (const other of others) {
        if (other === bot || other.mode !== 'walk') continue;
        const [dx, dy] = [bot.x - other.x, bot.y - other.y];
        const gap = Math.hypot(dx, dy);
        if (gap > PERSONAL || gap < 0.01) continue;
        const [x, y] = [bot.x + (dx / gap) * PUSH * dt, bot.y + (dy / gap) * PUSH * dt];
        if (!isBlocked(bot, x, y)) place(bot, x, y, dt);
      }
    },
  };
};
