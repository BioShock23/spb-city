import { crew } from '../engine/page/driving/cabin.ts';
import { vehicles } from '../engine/shared/driving/vehicles.ts';
import type { CarOwner, ForeignCar } from '../car/crash.ts';
import type { Game } from '../engine/page/boot/startup/game-object.ts';
import type { Motion } from './protocol.ts';

/** водитель из другой игры */
type Driver = Pick<Motion, 'x' | 'y' | 'yaw' | 'height' | 'vx' | 'vy' | 'spin'> & { id: number };

interface CarsOptions {
  /** модель и цвет машины этого водителя */
  lookOf?: (id: number) => { kind: number; colorSeed: number; big?: number };
  driverOf?: (id: number) => CarOwner;
  mass?: number;
}

export type NetCars = ReturnType<typeof createCars>;

const GOLDEN = 0.618;
const playerLook = (id: number) => ({ kind: 9, colorSeed: (id * GOLDEN) % 1 });
const BODY = { length: 2.6, width: 1.3 };

const playerDriver = (id: number): CarOwner => ({ target: id, officer: 0 });

/**
 * Машины из других игр среди стоящих машин движка. Физика их не двигает: ими управляет хозяин.
 * driverOf(id) говорит, чья это машина: { target, officer }.
 */
export const createCars = (game: Pick<Game, 'still'>, { lookOf = playerLook, driverOf = playerDriver, mass = 1 }: CarsOptions = {}) => {
  const cars = new Map<number, ForeignCar>();

  const park = (id: number) => {
    const car = { on: 1, ...lookOf(id), lit: 1, mass, remote: driverOf(id) } as ForeignCar;
    cars.set(id, car);
    game.still.push(car);
    return car;
  };

  const remove = (id: number) => {
    const at = game.still.indexOf(cars.get(id)!);
    if (at >= 0) game.still.splice(at, 1);
    if (!cars.get(id)?.remote.officer && driverOf===playerDriver) crew.proxies.delete(id);
    cars.delete(id);
  };

  return {
    all: () => [...cars.values()],
    /** Чья машина в этой точке города или undefined. */
    ownerAt([x, , z]: number[]) {
      const inside = ([, car]: [number, ForeignCar]) => {
        const [dx, dy, s, c] = [x - car.x, -z - car.y, Math.sin(car.yaw), Math.cos(car.yaw)];
        return Math.abs(dx * s + dy * c) < BODY.length && Math.abs(dx * c - dy * s) < BODY.width;
      };
      return [...cars].find(inside)?.[0];
    },
    show(drivers: Driver[]) {
      const present = new Set(drivers.map(({ id }) => id));
      for (const id of cars.keys()) if (!present.has(id)) remove(id);
      for (const { id, x, y, yaw, height, vx, vy, spin } of drivers) {
        const car=cars.get(id) ?? park(id);
        Object.assign(car,{x,y,yaw,z:height-0.15,vx,vy,w:spin,speed:Math.hypot(vx,vy)});
        if (driverOf===playerDriver) {
          const spec=vehicles[crew.rows.find(p=>p.id===id && !p.seat)?.model ?? 0];
          Object.assign(car,{wide:spec.width/vehicles[0].width,long:spec.length/vehicles[0].length});
          crew.proxies.set(id,car as typeof car & {isBodyHidden?:boolean});
        }
      }
    },
  };
};
