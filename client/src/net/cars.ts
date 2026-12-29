// @ts-nocheck
const GOLDEN = 0.618;
const playerLook = (id: number) => ({ kind: 9, colorSeed: (id * GOLDEN) % 1 });
const BODY = { length: 2.6, width: 1.3 };

const playerDriver = (id) => ({ target: id, officer: 0 });

/**
 * Машины из других игр среди стоящих машин движка. Физика их не двигает: ими управляет хозяин.
 * driverOf(id) говорит, чья это машина: { target, officer }.
 */
export const createCars = (game, { lookOf = playerLook, driverOf = playerDriver, mass = 1 } = {}) => {
  const cars = new Map();

  const park = (id: number) => {
    const car = { on: 1, ...lookOf(id), lit: 1, mass, remote: driverOf(id) };
    cars.set(id, car);
    game.still.push(car);
    return car;
  };

  const remove = (id) => {
    const at = game.still.indexOf(cars.get(id));
    if (at >= 0) game.still.splice(at, 1);
    cars.delete(id);
  };

  return {
    all: () => [...cars.values()],
    /** Чья машина в этой точке города или undefined. */
    ownerAt([x, , z]) {
      const inside = ([, car]) => {
        const [dx, dy, s, c] = [x - car.x, -z - car.y, Math.sin(car.yaw), Math.cos(car.yaw)];
        return Math.abs(dx * s + dy * c) < BODY.length && Math.abs(dx * c - dy * s) < BODY.width;
      };
      return [...cars].find(inside)?.[0];
    },
    show(drivers) {
      const present = new Set(drivers.map(({ id }) => id));
      for (const id of cars.keys()) if (!present.has(id)) remove(id);
      for (const { id, x, y, yaw, height, vx, vy, spin } of drivers)
        Object.assign(cars.get(id) ?? park(id), { x, y, yaw, z: height - 0.15, vx, vy, w: spin, speed: Math.hypot(vx, vy) });
    },
  };
};
