import { vectorLength } from '../../../shared/math/vector-length.js';
import { routePoint } from './car-position.js';

const { sin, cos, min, max, abs } = Math;

const NOTHING_AHEAD = 1000000000;

/** места посадки у стоящих трамваев рядом с игроком: точка у дверей и направление вагона */
export const openTramDoorZones = (trams) =>
  trams
    .filter((tram) => tram.sec && (tram.dr > 0.02 || (tram.wait > 0 && tram.v < 2 && !tram.no)) && tram.d < 260)
    .map((tram) => {
      const [x, y, yaw] = tram.sec[1];
      const hx = sin(yaw);
      const hy = cos(yaw);
      return [x - hx * 7, y - hy * 7, hx, hy];
    });

/** где будет кортеж на ближайших метрах маршрута */
const motorcadePointsNear = (cars, tram, range) => {
  const motorcadePoints = [];
  for (const car of cars) {
    if (car.cv !== undefined && vectorLength(car.x - tram.x, car.y - tram.y) < 110) {
      for (let reach = -car.hl; reach < 30 + car.v * 2.2; reach += 2.5) {
        const point = routePoint(car, max(0, car.s + reach));
        if (vectorLength(point[0] - tram.x, point[1] - tram.y) < range + 9) {
          motorcadePoints.push(point);
        }
      }
    }
  }
  return motorcadePoints;
};

/** где окажутся едущие машины через полторы секунды, не дальше своего перекрёстка */
const futureCarPoints = (nearCars) => {
  const futurePoints = [];
  for (const car of nearCars) {
    if (car.v > 1) {
      for (const seconds of [0.5, 1, 1.6]) {
        const ahead = car.hl + car.v * seconds;
        if (car.q && ahead > car.q.d + car.hl) {
          break;
        }
        futurePoints.push(routePoint(car, car.s + ahead));
      }
    }
  }
  return futurePoints;
};

/** сколько метров до машины, которая мешает трамваю */
export const tramBlockDistance = (world, tram) => {
  const { cars } = world;
  const trams = world.trams();
  const range = min(46, 9 + tram.v * 1.2 + (tram.v * tram.v) / 2.6);
  const nearCars = cars.filter(
    (car) => vectorLength(car.x - tram.x, car.y - tram.y) < range + 9 && car.bd && abs(car.z - (tram.z || 0)) < 2.4,
  );
  const motorcadePoints = motorcadePointsNear(cars, tram, range);
  const futurePoints = futureCarPoints(nearCars);
  if (!nearCars.length && !motorcadePoints.length) {
    return NOTHING_AHEAD;
  }
  for (let distance = 1; distance < range; distance += 1.6) {
    const tramPoint = trams.at(tram, tram.s + distance);
    for (const point of futurePoints) {
      const dx = point[0] - tramPoint[0];
      const dy = point[1] - tramPoint[1];
      if (dx * dx + dy * dy < 4.4) {
        return distance - 3;
      }
    }
    if (distance > 4 + (tram.v * tram.v) / 5) {
      for (const point of motorcadePoints) {
        const dx = point[0] - tramPoint[0];
        const dy = point[1] - tramPoint[1];
        if (dx * dx + dy * dy < 6.2 && abs(point[3] * tram.hx + point[4] * tram.hy) < 0.85) {
          return distance - 1.5;
        }
      }
    }
    for (const car of nearCars) {
      for (let i = 0; i < car.bd.L.length; i += 2) {
        const dx = car.bd.L[i] - tramPoint[0];
        const dy = car.bd.L[i + 1] - tramPoint[1];
        if (dx * dx + dy * dy < (1.48 + car.wd) ** 2) {
          return distance - car.wd;
        }
      }
    }
  }
  return NOTHING_AHEAD;
};
