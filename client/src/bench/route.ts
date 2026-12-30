import { clamp } from '../shared/math.ts';

export type Leg = 'street' | 'sky';

/** камера замера: высота над землёй, углы в радианах */
export interface Shot {
  leg: Leg;
  x: number;
  y: number;
  height: number;
  yaw: number;
  pitch: number;
}

/** Невский от Адмиралтейства к Фонтанке, по дороге. */
const NEVSKY = { from: [-36, -266], to: [1498, -644] };
const STREET = { seconds: 35, speed: 14, height: 1.9, sway: 0.7 };
const SKY = { seconds: 25, speed: 40, height: 70, climb: 4, pitch: -0.3 };

export const ROUTE_SECONDS = STREET.seconds + SKY.seconds;

const { atan2, hypot, PI, sin } = Math;
const [dx, dy] = [NEVSKY.to[0] - NEVSKY.from[0], NEVSKY.to[1] - NEVSKY.from[1]];
const LENGTH = hypot(dx, dy);
const AHEAD = atan2(dx, dy);

const along = (way: number) => ({ x: NEVSKY.from[0] + (dx / LENGTH) * way, y: NEVSKY.from[1] + (dy / LENGTH) * way });

/** Где камера через столько секунд от начала. Путь один и тот же у всех, иначе числа не сравнить. */
export const shotAt = (seconds: number): Shot => {
  const time = clamp(seconds, 0, ROUTE_SECONDS);
  if (time < STREET.seconds) {
    const look = sin((time / STREET.seconds) * PI * 4) * STREET.sway;
    return { leg: 'street', ...along(time * STREET.speed), height: STREET.height, yaw: AHEAD + look, pitch: 0.05 };
  }
  const flown = time - STREET.seconds;
  const risen = clamp(flown / SKY.climb, 0, 1);
  return {
    leg: 'sky',
    ...along(STREET.seconds * STREET.speed + flown * SKY.speed),
    height: STREET.height + (SKY.height - STREET.height) * risen,
    yaw: AHEAD + sin((flown / SKY.seconds) * PI * 2) * STREET.sway,
    pitch: SKY.pitch * risen,
  };
};
