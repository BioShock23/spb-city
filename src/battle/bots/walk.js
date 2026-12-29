import { wrapAngle } from '../../shared/angles.js';

const TURNS = [0, 0.5, -0.5, 1, -1, 1.6, -1.6, 2.3, -2.3];
const TURN_SPEED = 7;
const PASSED = 1;
const PERSONAL = 1.7;
const PUSH = 1.4;
const CAR = 2.4;
const CLIMB = 12;

export const turnTo = (bot, yaw, dt, speed = TURN_SPEED) => {
  const turn = wrapAngle(yaw - bot.yaw);
  bot.yaw = wrapAngle(bot.yaw + Math.sign(turn) * Math.min(Math.abs(turn), speed * dt));
  return Math.abs(turn);
};

export const headingTo = (from, to) => Math.atan2(to.x - from.x, to.y - from.y);

/** Ходьба бота: ground отвечает, где можно пройти, cars список машин боя. */
export const createWalk = ({ ground, slide, cars }) => {
  const isBlocked = (bot, x, y) => {
    if (!ground.isOpen(x, y) && ground.isOpen(bot.x, bot.y)) return true;
    return cars().some((car) => Math.hypot(car.x - x, car.y - y) < CAR && Math.hypot(car.x - bot.x, car.y - bot.y) > Math.hypot(car.x - x, car.y - y));
  };

  const place = (bot, x, y, dt) => {
    const height = ground.heightAt(x, y, bot.height);
    if (height === null) return false;
    Object.assign(bot, { x, y, height: Math.abs(height - bot.height) < 0.02 ? height : bot.height + (height - bot.height) * Math.min(1, dt * CLIMB) });
    return true;
  };

  /** Шаг к точке. Возвращает направление шага или null, если идти некуда. */
  const stepTo = (bot, point, pace, dt) => {
    const away = Math.hypot(point.x - bot.x, point.y - bot.y);
    const length = Math.min(pace * dt, away);
    if (length < 0.001) return null;
    const heading = headingTo(bot, point);
    for (const turn of TURNS) {
      const way = heading + turn * bot.side;
      const [x, y] = slide(bot.x, bot.y, bot.x + Math.sin(way) * length, bot.y + Math.cos(way) * length);
      if (isBlocked(bot, x, y) || !place(bot, x, y, dt)) continue;
      return way;
    }
    return null;
  };

  return {
    stepTo,
    /** Идёт по списку точек. Возвращает направление шага или null, когда стоит. */
    follow(bot, pace, dt) {
      const { path } = bot;
      while (path.length && Math.hypot(path[0].x - bot.x, path[0].y - bot.y) < PASSED) path.shift();
      if (!path.length) return null;
      const before = Math.hypot(path[0].x - bot.x, path[0].y - bot.y);
      const way = stepTo(bot, path[0], pace, dt);
      const gained = before - Math.hypot(path[0].x - bot.x, path[0].y - bot.y);
      bot.stuck = gained < pace * dt * 0.3 ? bot.stuck + dt : Math.max(0, bot.stuck - dt * 2);
      return way;
    },
    keepApart(bot, others, dt) {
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
