// @ts-nocheck
const NEAR = 60;
const TRAM = { steps: [-5, 0, 5], size: 1.4 };
const BUS = { size: 1.4, room: 11 };
const CAR = { size: 1, room: 8 };

const { abs, cos, hypot, sin } = Math;

/** Что объезжать этой машине: поток, стоящие машины и вагоны трамваев рядом с ней. */
export const obstaclesAround = (game, body) => {
  const list = [];
  const add = (x: number, y: number, size: number) => abs(x - body.x) < NEAR && abs(y - body.y) < NEAR && list.push({ x, y, size });
  for (const car of game.cars) add(car.x, car.y, car.bus ? BUS.size : CAR.size);
  for (const car of game.still) if (car !== body && car.on !== 0) add(car.x, car.y, CAR.size);
  for (const tram of game.trams) {
    const sections = tram.sections ?? [];
    for (const [x, y] of sections) for (const step of TRAM.steps) add(x + sin(sections[0][2]) * step, y + cos(sections[0][2]) * step, TRAM.size);
  }
  return list;
};

export const isFree = (game, x: number, y: number) =>
  [...game.cars, ...game.still].every((car) => car.on === 0 || hypot(car.x - x, car.y - y) > (car.bus ? BUS.room : CAR.room));
