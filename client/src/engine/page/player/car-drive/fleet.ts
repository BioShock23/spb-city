import { isBesideCar } from './delivery.ts';
import type { StandingCar } from '../../traffic/cars/car-record.ts';
import type { PlayerCar } from '../car-drive.ts';

const GOLDEN = 0.618;
const AXLES = 0.15;
const HIDE_PAUSE = 0.25;

const { hypot } = Math;

/** у каждой машины свой цвет, одинаковый в играх у всех */
export const colorOfNumber = (number: number) => (number * GOLDEN) % 1;

/** общая машина по сети: где стоит и кто за рулём */
export interface FleetCar {
  number: number;
  x: number;
  y: number;
  height: number;
  yaw: number;
  driver?: unknown;
}

export type Fleet = ReturnType<typeof createFleet>;

/**
 * Общие машины города. Свободные стоят среди стоящих машин движка, занятых тут нет: их рисует водитель.
 * Ближайшая свободная становится машиной игрока (car.parkedCar), поэтому посадка, салон и подсказка работают как с одной своей.
 */
export function createFleet({ car, still, player, ground, clearParked, dress = () => {}, canSit = () => true, sit }: {
  car: PlayerCar;
  still: StandingCar[];
  player: { x: number; y: number; g: number };
  ground: (x: number, y: number, maxHeight: number) => number | null;
  clearParked: (bodies: StandingCar[]) => void;
  dress?: (body: StandingCar) => void;
  canSit?: () => boolean;
  sit: () => void;
}) {
  const free = new Map<number, StandingCar>();
  let driven = 0;
  let boarding = 0;
  let ask: ((number: number) => unknown) | null = null;
  let hidePause = 0;

  const distanceTo = (body: StandingCar) => hypot(body.x - player.x, body.y - player.y);

  const remove = (number: number) => {
    const at = still.indexOf(free.get(number)!);
    if (at >= 0) {
      still.splice(at, 1);
    }
    if (car.parkedCar === free.get(number)) {
      car.parkedCar = null;
    }
    free.delete(number);
  };

  const put = ({ number, x, y, height, yaw }: FleetCar) => {
    let body = free.get(number);
    if (!body) {
      body = { kind: 9, colorSeed: colorOfNumber(number), lit: 1, on: 1, anchored: true, number } as StandingCar;
      dress(body);
      free.set(number, body);
      still.push(body);
    }
    const surface = ground(x, y, height + 1.5) ?? ground(x, y, height + 6) ?? height;
    Object.assign(body, { x, y, yaw, z: surface - AXLES });
  };

  /** машину, из которой только что вышли, движок поставил сам: она становится общей под своим номером */
  const adoptLeftCar = () => {
    if (!driven || car.on) {
      return;
    }
    if (car.parkedCar && !free.has(driven)) {
      free.set(driven, Object.assign(car.parkedCar, { anchored: true, lit: 1, number: driven }));
    }
    driven = 0;
  };

  const pickNearest = () => {
    let nearest: StandingCar | null = null;
    for (const body of free.values()) {
      if (!nearest || distanceTo(body) < distanceTo(nearest)) {
        nearest = body;
      }
    }
    car.parkedCar = nearest;
  };

  const takeSeat = () => {
    const body = free.get(boarding);
    if (!body || !canSit()) {
      boarding = 0;
      return;
    }
    if (!car.prep()) {
      return;
    }
    car.parkedCar = body;
    car.colorSeed = body.colorSeed;
    free.delete(boarding);
    driven = boarding;
    boarding = 0;
    sit();
  };

  return {
    /** все машины, где они и кто за рулём: { number, x, y, height, yaw, driver } */
    set(cars: FleetCar[]) {
      adoptLeftCar();
      if (!cars.some(({ number }) => number === boarding)) {
        boarding = 0;
      }
      const standing = new Set(cars.filter(({ driver, number }) => !driver && number !== driven).map(({ number }) => number));
      for (const number of [...free.keys()]) {
        if (!standing.has(number) && number !== boarding) {
          remove(number);
        }
      }
      for (const place of cars) {
        if (standing.has(place.number)) {
          put(place);
        }
      }
      hidePause = 0;
      if (!car.on) {
        pickNearest();
      }
    },
    /** сажает игрока в свободную машину, как только готов салон */
    board(number: number) {
      adoptLeftCar();
      if (car.on || !free.has(number)) {
        return false;
      }
      boarding = number;
      takeSeat();
      return true;
    },
    /** answer(number) решает, можно ли сесть сейчас; true сажает сразу, иначе потом позовут board */
    onAsk(answer: (number: number) => unknown) {
      ask = answer;
    },
    /** можно ли садиться в машину под рукой прямо сейчас */
    mayBoard: () => !ask || ask(car.parkedCar!.number!) === true,
    /** номер машины под рукой или 0 */
    get near() {
      return !car.on && car.parkedCar && isBesideCar(car.parkedCar, player) ? car.parkedCar.number ?? 0 : 0;
    },
    /** номер машины, в которой игрок едет или в которую садится, или 0 */
    handoff(number:number) {
      boarding = 0;
      driven = number;
      car.colorSeed = colorOfNumber(number);
    },
    get driven() {
      return car.on ? driven : boarding;
    },
    /** достаёт ли игрок до свободной машины */
    isBeside: (number: number) => free.has(number) && isBesideCar(free.get(number)!, player),
    /** где стоит свободная машина или null */
    placeOf(number: number) {
      adoptLeftCar();
      const body = free.get(number);
      return body ? { x: body.x, y: body.y, height: body.z + AXLES, yaw: body.yaw } : null;
    },
    /** свободные машины для карты */
    get free() {
      return [...free.values()];
    },
    step(dt: number) {
      adoptLeftCar();
      if (boarding) {
        takeSeat();
      }
      if (!car.on) {
        pickNearest();
      }
      hidePause -= dt;
      if (hidePause <= 0) {
        hidePause = HIDE_PAUSE;
        clearParked([...free.values()]);
      }
    },
  };
}
