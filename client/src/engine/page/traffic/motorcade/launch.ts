// @ts-nocheck
import { vectorLength } from '../../../shared/math/vector-length.ts';
import { MOTORCADE_SPACING, MOTORCADE_SPEED, isInMotorcade, motorcadeLineup } from './lineup.ts';

const { sin, cos, max, random } = Math;

/** ставит кортеж на маршрут, освобождает ему место и добавляет впереди медленные машины, которые он обгонит */
export const createLaunch = ({ traffic, cars, player, isOnTramTrack, arcHeadings }) => {
  const placeCar = ([model, color, bigScale, longScale, wideScale]: number[], place: number, { route, leadS, followRoute }) => {
    const car = traffic.add(route[0], 0, {
      kind: model,
      colorSeed: color,
      convoyPlace: place,
      big: bigScale,
      long: longScale,
      wide: wideScale,
      halfLength: (model == 4 ? 2.75 : model == 5 || model == 7 ? 2.3 : 2.25) * bigScale * longScale,
      halfWidth: 0.95 * bigScale * wideScale + (model == 4 ? 0.05 : 0),
    });
    let s = leadS - place * MOTORCADE_SPACING;
    let i = 0;
    for (; s > route[i].len;) {
      s -= route[i].len;
      i++;
    }
    car.route = route.slice(max(0, i - 2));
    for (let j = max(0, i - 2); j < i; j++) {
      s += route[j].len;
    }
    car.routeDistance = s;
    car.next = followRoute;
    car.convoySpeed = MOTORCADE_SPEED;
    car.speed = MOTORCADE_SPEED * 0.8;
    return car;
  };

  const isInTheWay = (convoyCar, leader, other) => {
    const point = traffic.pos(convoyCar, convoyCar.routeDistance);
    return (
      vectorLength(point[0] - other.x, point[1] - other.y) < 9 ||
      ([12, 24, 36, 48].some((ahead) => {
        const point = traffic.pos(leader, leader.routeDistance + ahead);
        return vectorLength(point[0] - other.x, point[1] - other.y) < 7;
      }) &&
        vectorLength(other.x - player.x, other.y - player.y) > 210)
    );
  };

  const clearPlace = (convoy) => {
    for (let i = cars.length - 1; i >= 0; i--) {
      if (convoy.some((car) => isInTheWay(car, convoy[0], cars[i]))) {
        traffic.kill(i);
      }
    }
  };

  /** попутные машины позади игрока, которым кортеж и так встретится */
  const countCarsAhead = (heading: number[]) =>
    cars.filter(
      (car) =>
        !isInMotorcade(car) &&
        !car.bus &&
        sin(car.yaw) * heading[0] + cos(car.yaw) * heading[1] > 0.5 &&
        (car.x - player.x) * heading[0] + (car.y - player.y) * heading[1] < -20 &&
        vectorLength(car.x - player.x, car.y - player.y) < 150,
    ).length;

  const isFreeForFiller = (filler) =>
    !(
      vectorLength(filler.x - player.x, filler.y - player.y) < 70 ||
      cars.some((car) => vectorLength(car.x - filler.x, car.y - filler.y) < 8) ||
      isOnTramTrack(filler.x, filler.y)
    );

  const addSlowCarsAhead = ({ arc, route, leadS }, leadDistance: number) => {
    let carsAhead = countCarsAhead(arcHeadings(arc)[0]);
    for (
      let offset = 145, attempts = 0;
      offset < leadDistance - 70 && carsAhead < 5 && attempts < 40;
      offset += 14 + random() * 7, attempts++
    ) {
      let s = leadS + offset;
      let i = 0;
      for (; i < route.length && s > route[i].len;) {
        s -= route[i++].len;
      }
      const path = route[i];
      if (!path) {
        break;
      }
      if (path.cluster || path.isConnector || s < 4 || s > path.len - 6) {
        continue;
      }
      const filler = traffic.add(traffic.lane(path.a, 0), s);
      if (isFreeForFiller(filler)) {
        filler.savedSpeedFactor = filler.speedFactor;
        filler.speedFactor *= 0.45;
        filler.speed = 6;
        cars.push(filler);
        carsAhead++;
      }
    }
  };

  return function launchConvoy(plan, leadDistance: number) {
    const convoy = motorcadeLineup.map((look, place) => placeCar(look, place, plan));
    clearPlace(convoy);
    cars.push(...convoy);
    addSlowCarsAhead(plan, leadDistance);
    return convoy;
  };
};
