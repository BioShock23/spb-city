const PLAYER_CAR = 9;
const GOLDEN = 0.618;

/** Машины других игроков среди стоящих машин движка. Физика их не двигает: ими управляет хозяин. */
export const createCars = (game) => {
  const cars = new Map();

  const park = (id) => {
    const car = { on: 1, k: PLAYER_CAR, c: (id * GOLDEN) % 1, lit: 1, remote: true };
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
    show(drivers) {
      const present = new Set(drivers.map(({ id }) => id));
      for (const id of cars.keys()) if (!present.has(id)) remove(id);
      for (const { id, x, y, yaw, height, vx, vy } of drivers)
        Object.assign(cars.get(id) ?? park(id), { x, y, yaw, z: height - 0.15, v: Math.hypot(vx, vy) });
    },
  };
};
