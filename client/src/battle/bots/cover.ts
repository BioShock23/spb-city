import type { Game } from '../../engine/page/boot/startup/game-object.ts';
import type { Circle, Parked } from '../../net/protocol.ts';
import type { Chance } from './chance.ts';
import type { Ground, Point } from './ground.ts';

/** место, где прячется бот, и место, откуда он стреляет; low: за машиной, там надо пригнуться */
export interface Cover {
  hide: Point;
  peek: Point;
  low: boolean;
}

interface CoverSearch {
  circle: Circle | null;
  others: Point[];
}

interface CoverParts {
  ground: Pick<Ground, 'isClear' | 'isOpen' | 'sees'>;
  slide: Game['collideWithParkedCars'];
  cars: () => Parked[];
  chance: Chance;
}

export type Covers = ReturnType<typeof createCovers>;

const TRIES = 18;
const REACH: [from: number, to: number] = [1.5, 13];
const PEEKS = 8;
const PEEK: [from: number, to: number] = [1.4, 2.4];
const BEHIND_CAR = [1, 1.6, 2.2, 2.8, 3.4];
const BODY = { length: 2.2, width: 0.95 };
const ROOM = 3;
const TOO_CLOSE = 6;

const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);

/** Ищет, за чем спрятаться от врага: за углом дома или за машиной. */
export const createCovers = ({ ground, slide, cars, chance }: CoverParts) => {
  const isCar = (x: number, y: number) => {
    const inside = (car: Parked) => {
      const [dx, dy, s, c] = [x - car.x, y - car.y, Math.sin(car.yaw), Math.cos(car.yaw)];
      return Math.abs(dx * s + dy * c) < BODY.length && Math.abs(dx * c - dy * s) < BODY.width;
    };
    if (cars().some(inside)) return true;
    const [px, py] = slide(x, y, x, y);
    return px !== x || py !== y;
  };

  /** Между местом и врагом стоит машина, причём вплотную к месту. */
  const isBehindCar = (spot: Point, enemy: Point) => {
    const away = distance(spot, enemy);
    if (away < TOO_CLOSE) return false;
    return BEHIND_CAR.some((step) => isCar(spot.x + ((enemy.x - spot.x) * step) / away, spot.y + ((enemy.y - spot.y) * step) / away));
  };

  const peekFrom = (hide: Point, enemy: Point) => {
    for (let i = 0; i < PEEKS; i++) {
      const [angle, away] = [(i * Math.PI * 2) / PEEKS, chance.between(...PEEK)];
      const spot = { x: hide.x + Math.sin(angle) * away, y: hide.y + Math.cos(angle) * away };
      if (ground.isClear(hide, spot) && !isCar(spot.x, spot.y) && ground.sees(spot, enemy)) return spot;
    }
    return null;
  };

  const coverAt = (hide: Point, enemy: Point): Cover | null => {
    if (ground.sees(hide, enemy)) return isBehindCar(hide, enemy) ? { hide, peek: hide, low: true } : null;
    const peek = peekFrom(hide, enemy);
    return peek && { hide, peek, low: false };
  };

  return {
    /** Ближайшее укрытие, до которого можно дойти по прямой, или null. */
    find(bot: Point, enemy: Point, { circle, others }: CoverSearch) {
      let [best, least]: [Cover | null, number] = [null, Infinity];
      for (let i = 0; i < TRIES; i++) {
        const [angle, away] = [chance.between(0, Math.PI * 2), i ? chance.between(...REACH) : 0];
        const hide = { x: bot.x + Math.sin(angle) * away, y: bot.y + Math.cos(angle) * away };
        const closer = Math.max(0, distance(bot, enemy) - distance(hide, enemy));
        const cost = away - closer * 0.4;
        if (cost >= least || distance(hide, enemy) < TOO_CLOSE || (circle && distance(hide, circle) > circle.radius - 2)) continue;
        if (!ground.isOpen(hide.x, hide.y) || isCar(hide.x, hide.y) || !ground.isClear(bot, hide) || others.some((other) => other !== bot && distance(other, hide) < ROOM)) continue;
        const cover = coverAt(hide, enemy);
        if (cover) [best, least] = [cover, cost];
      }
      return best;
    },
    /** Прячет ли укрытие до сих пор: враг мог обойти. */
    holds: ({ hide, low }: Cover, enemy: Point) => (low ? isBehindCar(hide, enemy) : !ground.sees(hide, enemy)),
  };
};
