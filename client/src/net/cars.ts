import { crew } from '../engine/page/driving/cabin.ts';
import { vehicles } from '../engine/shared/driving/vehicles.ts';
import type { CarOwner, ForeignCar } from '../car/crash.ts';
import type { Game } from '../engine/page/boot/startup/game-object.ts';
import type { Motion } from './protocol.ts';
import type { GuestTarget } from '../people/targets.ts';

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

  /** Physical proxy ownership, independent of which seats are occupied. */
  function vehicleAt([x, , z]:number[]){
    const inside = ([, car]: [number, ForeignCar]) => {
      const [dx, dy, s, c] = [x - car.x, -z - car.y, Math.sin(car.yaw), Math.cos(car.yaw)];
      return Math.abs(dx * s + dy * c) < BODY.length && Math.abs(dx * c - dy * s) < BODY.width;
    };
    return [...cars].find(inside)?.[0];
  }

  return {
    all: () => [...cars.values()],
    // A traffic proxy is a solid obstacle for other vehicles, never an avatar.
    // Contacts use the same interpolated pose and model as the visible occupants.
    occupants(): GuestTarget[] {
      if (driverOf !== playerDriver) return [];
      return crew.bodies.flatMap(body => {
        if (body.id === crew.me || (!cars.has(body.driver) && body.driver !== crew.me)) return [];
        return [body.head,body.chest,body.knees].map(({x,y,height,r}) => ({
          kind: 'player' as const, id:body.id, x, z:-y, bottom:height-r, height:2*r, radius:r, seated:true,
        }));
      });
    },
    /** Кого ранит пуля в этой точке: сидящего в ней, а через кузов хозяина машины. Своя машина от своих пуль защищает. */
    ownerAt(point:number[]) {
      if (driverOf !== playerDriver) return vehicleAt(point);
      const [x,height,z]=point;
      const seated = crew.touching(x,-z,height,0).find(person =>
        person.id !== crew.me && (cars.has(person.driver) || person.driver === crew.me));
      if (seated) return seated.id;
      const owner = vehicleAt(point);
      return owner === crew.current ? undefined : owner;
    },
    vehicleAt,
    show(drivers: Driver[]) {
      const present = new Set(drivers.map(({ id }) => id));
      for (const id of cars.keys()) if (!present.has(id)) remove(id);
      for (const { id, x, y, yaw, height, vx, vy, spin } of drivers) {
        const car=cars.get(id) ?? park(id);
        Object.assign(car,{x,y,yaw,z:height-0.15,vx,vy,w:spin,speed:Math.hypot(vx,vy)});
        if (driverOf===playerDriver) {
          const spec=vehicles[crew.rows.find(p=>p.id===id && p.driver===id)?.model ?? 0];
          Object.assign(car,{wide:spec.width/vehicles[0].width,long:spec.length/vehicles[0].length});
          crew.proxies.set(id,car as typeof car & {isBodyHidden?:boolean});
        }
      }
    },
  };
};
