import type { Game } from '../../engine/page/boot/startup/game-object.ts';
import type { PoliceCar } from './fleet.ts';

const NEAR = 60;
const TRAM = { steps: [-5, 0, 5], size: 1.4 };
const BUS = { size: 1.4, room: 11 };
const CAR = { size: 1, room: 8 };

const { abs, cos, hypot, sin } = Math;

export interface Obstacle {
  x: number;
  y: number;
  size: number;
}

/** Что объезжать этой машине: поток, стоящие машины и вагоны трамваев рядом с ней. */
export const obstaclesAround = (game: Pick<Game, 'cars' | 'still' | 'trams'>, body: PoliceCar) => {
  const list: Obstacle[] = [];
  const add = (x: number, y: number, size: number) => abs(x - body.x) < NEAR && abs(y - body.y) < NEAR && list.push({ x, y, size });
  for (const car of game.cars) add(car.x, car.y, car.bus ? BUS.size : CAR.size);
  for (const car of game.still) if (car !== body && car.on !== 0) add(car.x, car.y, CAR.size);
  for (const tram of game.trams) {
    const sections = tram.sections ?? [];
    for (const [x, y] of sections) for (const step of TRAM.steps) add(x + sin(sections[0][2]) * step, y + cos(sections[0][2]) * step, TRAM.size);
  }
  return list;
};

/** машина потока или стоящая: у первых есть bus, у вторых on */
interface Standing {
  x: number;
  y: number;
  on?: number;
  bus?: number;
}

export const isFree = (game: Pick<Game, 'cars' | 'still'>, x: number, y: number) =>
  ([...game.cars, ...game.still] as Standing[]).every((car) => car.on === 0 || hypot(car.x - x, car.y - y) > (car.bus ? BUS.room : CAR.room));
