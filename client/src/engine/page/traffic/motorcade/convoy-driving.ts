import { vectorLength } from '../../../shared/math/vector-length.ts';
import { MOTORCADE_SPEED, isInMotorcade } from './lineup.ts';
import type { MotorcadePlayer } from '../motorcade.ts';
import type { TrafficCar } from '../cars/car-record.ts';
import type { BodyOwner } from '../cars/bodies.ts';
import type { CarTraffic } from '../cars.ts';

const { sin, cos, max } = Math;

export const isBehindPlayer = (car: { x: number; y: number }, player: MotorcadePlayer) => (car.x - player.x) * sin(player.yaw) + (car.y - player.y) * cos(player.yaw) < 0;

/** машина притормаживает, если отстали едущие за ней, и прибавляет, если отстала сама */
export const keepSpacing = (convoy: TrafficCar[]) => {
  let recentGap = 0;
  for (let i = convoy.length - 1; i >= 0; i--) {
    const gap = i ? vectorLength(convoy[i].x - convoy[i - 1].x, convoy[i].y - convoy[i - 1].y) : 0;
    convoy[i].convoySpeed = MOTORCADE_SPEED * (recentGap > 27 ? max(0.15, 1 - (recentGap - 27) / 38) : gap > 24 ? 1.25 : 1);
    recentGap = max(gap, recentGap * 0.8);
  }
};

/** разгоняет затор: вся цепочка стоящих друг за другом машин обязана ехать */
const pushJamForward = (blocker: BodyOwner) => {
  let current: BodyOwner | false | null | undefined = blocker;
  for (let i = 0; current && i < 14 && current.currentPath && !isInMotorcade(current); i++) {
    current.isJammed = 1;
    current.sirenYield = {
      elapsed: 0,
      run: 1,
    };
    const ahead = current.speed < 1 && current.blocker;
    if (ahead && ahead.currentPath && !isInMotorcade(ahead) && cos(ahead.yaw! - current.yaw!) < -0.5) {
      current.targetShift = max(current.targetShift!, 0.6);
    }
    current = current.speed < 1 && current.blocker;
  }
};

/** освобождает застрявшие машины кортежа, а безнадёжные помехи убирает, пока игрок не видит */
export const createJamClearing = ({ traffic, cars, player }: { traffic: CarTraffic; cars: TrafficCar[]; player: MotorcadePlayer }) => {
  const isOutOfSight = (blocker: BodyOwner) => vectorLength(blocker.x! - player.x, blocker.y! - player.y) > (isBehindPlayer(blocker as TrafficCar, player) ? 40 : 170);

  return function clearJams(convoy: TrafficCar[], dt: number) {
    for (const car of convoy) {
      car.stuckTime = car.speed < 0.8 ? (car.stuckTime || 0) + dt : 0;
      const blocker = car.blocker;
      if (car.stuckTime > 1 && blocker && blocker.currentPath && !isInMotorcade(blocker)) {
        pushJamForward(blocker);
        if (car.stuckTime > 5 && isOutOfSight(blocker)) {
          const index = cars.indexOf(blocker as TrafficCar);
          if (index >= 0) {
            traffic.kill(index);
          }
        }
      }
    }
  };
};
