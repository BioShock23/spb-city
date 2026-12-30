import { vectorLength } from '../../../shared/math/vector-length.ts';
import { routePoint } from './car-position.ts';
import type { TrafficWorld, TramList } from '../cars.ts';
import type { StreetTram } from '../trams.ts';
import type { TrafficCar } from './car-record.ts';

const { sin, cos, min, max, abs } = Math;

const NOTHING_AHEAD = 1000000000;

/** места посадки у стоящих трамваев рядом с игроком: точка у дверей и направление вагона */
export const openTramDoorZones = (trams: TramList) =>
  trams
    .filter((tram: StreetTram) => tram.sections && (tram.doorOpenness! > 0.02 || (tram.wait > 0 && tram.speed < 2 && !tram.no)) && tram.distance < 260)
    .map((tram: StreetTram) => {
      const [x, y, yaw] = tram.sections![1];
      const hx = sin(yaw);
      const hy = cos(yaw);
      return [x - hx * 7, y - hy * 7, hx, hy];
    });

/** где будет кортеж на ближайших метрах маршрута */
const motorcadePointsNear = (cars: TrafficCar[], tram: StreetTram, range: number) => {
  const motorcadePoints = [];
  for (const car of cars) {
    if (car.convoyPlace !== undefined && vectorLength(car.x - tram.x, car.y - tram.y) < 110) {
      for (let reach = -car.halfLength; reach < 30 + car.speed * 2.2; reach += 2.5) {
        const point = routePoint(car, max(0, car.routeDistance + reach));
        if (vectorLength(point[0] - tram.x, point[1] - tram.y) < range + 9) {
          motorcadePoints.push(point);
        }
      }
    }
  }
  return motorcadePoints;
};

/** где окажутся едущие машины через полторы секунды, не дальше своего перекрёстка */
const futureCarPoints = (nearCars: TrafficCar[]) => {
  const futurePoints = [];
  for (const car of nearCars) {
    if (car.speed > 1) {
      for (const seconds of [0.5, 1, 1.6]) {
        const ahead = car.halfLength + car.speed * seconds;
        if (car.nextJunction && ahead > car.nextJunction.distance + car.halfLength) {
          break;
        }
        futurePoints.push(routePoint(car, car.routeDistance + ahead));
      }
    }
  }
  return futurePoints;
};

/** сколько метров до машины, которая мешает трамваю */
export const tramBlockDistance = (world: TrafficWorld, tram: StreetTram) => {
  const { cars } = world;
  const trams = world.trams();
  const range = min(46, 9 + tram.speed * 1.2 + (tram.speed * tram.speed) / 2.6);
  const nearCars = cars.filter(
    (car: TrafficCar) => vectorLength(car.x - tram.x, car.y - tram.y) < range + 9 && car.collisionBody && abs(car.z - (tram.z || 0)) < 2.4,
  );
  const motorcadePoints = motorcadePointsNear(cars, tram, range);
  const futurePoints = futureCarPoints(nearCars);
  if (!nearCars.length && !motorcadePoints.length) {
    return NOTHING_AHEAD;
  }
  for (let distance = 1; distance < range; distance += 1.6) {
    const tramPoint = trams.at(tram, tram.pathDistance + distance);
    for (const point of futurePoints) {
      const dx = point[0] - tramPoint[0];
      const dy = point[1] - tramPoint[1];
      if (dx * dx + dy * dy < 4.4) {
        return distance - 3;
      }
    }
    if (distance > 4 + (tram.speed * tram.speed) / 5) {
      for (const point of motorcadePoints) {
        const dx = point[0] - tramPoint[0];
        const dy = point[1] - tramPoint[1];
        if (dx * dx + dy * dy < 6.2 && abs(point[3] * tram.headingX + point[4] * tram.headingY) < 0.85) {
          return distance - 1.5;
        }
      }
    }
    for (const car of nearCars) {
      for (let i = 0; i < car.collisionBody!.circleCenters.length; i += 2) {
        const dx = car.collisionBody!.circleCenters[i] - tramPoint[0];
        const dy = car.collisionBody!.circleCenters[i + 1] - tramPoint[1];
        if (dx * dx + dy * dy < (1.48 + car.halfWidth) ** 2) {
          return distance - car.halfWidth;
        }
      }
    }
  }
  return NOTHING_AHEAD;
};
