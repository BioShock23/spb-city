// @ts-nocheck
import { clamp } from '../shared/math.ts';

const TIGHT = 400;

const mix = (from: number, to: number, share: number) => from + (to - from) * share;

/** Где самолёт на своей прямой. До вылета и после прилёта стоит на её концах. */
export const planeAt = ({ x, y, height, vx, vy, since, until }, now: number) => {
  const seconds = (clamp(now, since, until) - since) / 1000;
  return { x: x + vx * seconds, y: y + vy * seconds, height, yaw: Math.atan2(vx, vy) };
};

/**
 * Что известно о бое: этап, самолёт, круг и чем бой кончился для игрока.
 * Всё время в миллисекундах часов сервера.
 */
export const createRound = () => {
  let own = 0;
  let data = null;
  let field = null;
  const places = new Map();

  const circle = (now: number) => {
    if (!data) return null;
    const { from, to, since, until } = data.zone;
    const share = until > since ? clamp((now - since) / (until - since), 0, 1) : Number(now >= since);
    return { x: mix(from.x, to.x, share), y: mix(from.y, to.y, share), radius: mix(from.radius, to.radius, share) };
  };

  return {
    /** gathering, flight, fight, over или null, пока сервер ничего не рассказал. */
    get phase() {
      return data?.phase ?? null;
    },
    /** Последнее сообщение round целиком. */
    get data() {
      return data;
    },
    get own() {
      return own;
    },
    /** { place, kills }, когда игрок выбыл или победил, иначе null. */
    get result() {
      return places.get(own) ?? null;
    },
    /** Номер победителя или 0. */
    get winner() {
      return [...places].find(([, { place }]) => place === 1)?.[0] ?? 0;
    },
    /** Маленькое место внутри стен, где улиц почти нет. */
    get tight() {
      return Boolean(field) && field.radius < TIGHT;
    },
    isOut: (id) => places.has(id),
    /** Круг, каким он виден сейчас: { x, y, radius } или null. */
    circle,
    isOutside({ x, y }, now: number) {
      const zone = data?.phase === 'fight' && circle(now);
      return Boolean(zone) && Math.hypot(x - zone.x, y - zone.y) > zone.radius;
    },
    /** Где сейчас самолёт: { x, y, height, yaw } или null, если он не летит. */
    plane(now: number) {
      if (data?.phase !== 'flight') return null;
      return planeAt(data.flight, now);
    },
    receive(message) {
      if (message.type === 'welcome') {
        own = message.id;
        data = null;
        field = null;
        places.clear();
      } else if (message.type === 'round') {
        data = message;
        if (!field || message.zone.stage <= 1) field = message.zone.from;
      }
      else if (message.type === 'placed') places.set(message.id, { place: message.place, kills: message.kills });
    },
  };
};
