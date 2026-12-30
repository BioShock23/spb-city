import { vectorLength } from '../../../shared/math/vector-length.ts';
import { parkingSide } from '../../../shared/traffic/lanes.ts';
import { laneOffset } from '../lanes.ts';
import { isInMotorcade } from './lineup.ts';
import type { TrafficCar } from '../cars/car-record.ts';
import type { CarTraffic } from '../cars.ts';
import type { MotorcadePlayer } from '../motorcade.ts';
import type { Flag } from '../../../shared/math/scalar.ts';

const { cos, abs, min, max } = Math;

/** насколько прижаться к обочине и хватит ли там места, чтобы пропустить */
export const pullOverShift = (car: TrafficCar): [shift: number, hasRoom: Flag] => {
  const lane = car.currentPath;
  if (lane.isConnector || lane.laneIndex < 0) {
    return [0, 1];
  }
  const road = lane.a.r;
  const ownOffset = laneOffset(road, lane.a.direction, lane.laneIndex) * lane.a.direction;
  const roadParking = parkingSide(road);
  const halfWidth = road.w / 2;
  const side = road.isOneWay && ownOffset > 1 ? -1 : 1;
  const sideCode = side * (road.isOneWay ? -1 : -lane.a.direction);
  const hasParking = roadParking == 2 || roadParking == sideCode;
  const maxOffset = halfWidth - (hasParking ? 2.1 : side < 0 ? 0.5 : 0.12) - car.halfWidth;
  const laneFromCurb = road.isOneWay ? (side > 0 ? lane.laneIndex : lane.a.laneCount - 1 - lane.laneIndex) : lane.laneIndex;
  const target = max(abs(ownOffset), maxOffset - laneFromCurb * 2.28);
  return [(target - abs(ownOffset)) * side, target - car.halfWidth > 1.15];
};

export const stopGivingWay = (car: TrafficCar) => {
  car.sirenYield = null;
  car.targetShift = 0;
  car.isJammed = 0;
};

/** как обычные машины уступают кортежу: прижимаются, а если некуда, уезжают вперёд */
export const createGivingWay = ({ traffic, cars, player }: { traffic: CarTraffic; cars: TrafficCar[]; player: MotorcadePlayer }) => {
  /** точки пути вокруг кортежа и впереди него: x, y, высота и расстояние от машины */
  const convoyCorridor = (convoy: TrafficCar[]) => {
    const tail = convoy[convoy.length - 1];
    const corridor = [];
    for (const car of convoy) {
      const place = convoy.indexOf(car);
      const maxReach = place ? max(22, min(130, vectorLength(convoy[place - 1].x - car.x, convoy[place - 1].y - car.y))) : 130;
      for (let reach = car === tail ? -10 : 0; reach < maxReach; reach += 3) {
        const point = traffic.pos(car, max(0, car.routeDistance + reach));
        corridor.push(point[0], point[1], point[2], reach);
      }
    }
    return corridor;
  };

  const isInCorridor = (car: TrafficCar, leader: TrafficCar, corridor: number[]) => {
    if (abs(car.x - leader.x) < 190 && abs(car.y - leader.y) < 190) {
      const margin = car.r.w / 2 + 3;
      for (let i = 0; i < corridor.length; i += 4) {
        if (
          abs(corridor[i] - car.x) < margin &&
          abs(corridor[i + 1] - car.y) < margin &&
          abs(corridor[i + 2] - car.z) < 2.5 &&
          vectorLength(corridor[i] - car.x, corridor[i + 1] - car.y) < margin
        ) {
          return true;
        }
      }
    }
    return false;
  };

  const giveWay = (car: TrafficCar, leader: TrafficCar, stuckSeconds: number) => {
    const pullOver = car.currentPath.isConnector ? null : pullOverShift(car);
    if (!car.sirenYield) {
      car.sirenYield = {
        elapsed: 0,
      };
    }
    if (car.savedSpeedFactor) {
      car.speedFactor = car.savedSpeedFactor;
      car.savedSpeedFactor = 0;
    }
    car.sirenYield.elapsed = 0;
    if (!pullOver) {
      car.sirenYield.run = 1;
      return;
    }
    car.sirenYield.run =
      car.isJammed ||
      (!pullOver[1] && cos(car.yaw - leader.yaw) > 0.5) ||
      vectorLength(car.x - player.x, car.y - player.y) < (car.bus ? 26 : 13);
    if (car.sirenYield.run && car.speed < 1) {
      car.isJammed = 1;
    }
    if (!car.sirenYield.run) {
      car.targetShift = pullOver[0] + (stuckSeconds > 5 && car === leader.blocker ? 0.4 : 0);
    }
  };

  return function giveWayToConvoy(convoy: TrafficCar[], stuckSeconds: number, dt: number) {
    const leader = convoy[0];
    const corridor = convoyCorridor(convoy);
    for (const car of cars) {
      if (isInMotorcade(car)) {
        continue;
      }
      if (isInCorridor(car, leader, corridor)) {
        giveWay(car, leader, stuckSeconds);
      } else if (car.sirenYield && (car.sirenYield.elapsed += dt) > 1.2 + car.colorSeed * 2) {
        stopGivingWay(car);
      }
    }
  };
};
