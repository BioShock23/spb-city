import { trafficLightState } from '../signals.ts';
import { revokeGrant } from './junction-grants.ts';
import { stopAccel } from './obstacles.ts';
import type { TrafficCar } from './car-record.ts';
import type { Pace } from './driver.ts';
import type { Grant } from './junction-grants.ts';

const { min, max } = Math;

const NO_LIMIT = 99;

/** торможение перед перекрёстком, на проезд которого ещё нет разрешения */
const junctionAccel = (car: TrafficCar, pace: Pace, time: number) => {
  const junction = car.nextJunction;
  let accel = NO_LIMIT;
  if (!junction) {
    return accel;
  }
  const stopDistance = junction.hasTrafficLight && junction.line < junction.distance ? junction.line : junction.distance - 0.4;
  if (junction.red && !junction.stop && stopDistance > 7 && car.speed > 3) {
    const secondsToGreen = (((junction.greenPhase ?? 0) - ((time / 30) % 1) + 2.56) % 1) * 30;
    const glideSpeed = max(3, stopDistance / max(1, secondsToGreen));
    if (car.speed > glideSpeed) {
      accel = min(accel, max(-1.7, (glideSpeed - car.speed) * 0.6 - 0.3));
    }
  }
  if (car.speed * car.speed < 2 * 7.5 * max(0.3, stopDistance) || car.speed < 2) {
    accel = min(accel, stopAccel(car, pace, stopDistance, 0.5));
    if (stopDistance < 14) {
      car.isWaitingLight = junction.red;
    }
  } else if (junction.red || junction.distance > 0) {
    accel = min(accel, -6.5);
  }
  return accel;
};

/** торможение перед стоп-линиями маршрута на красный и жёлтый */
const stopLineAccel = (car: TrafficCar, pace: Pace, time: number) => {
  const junction = car.nextJunction;
  let accel = NO_LIMIT;
  let base = -car.routeDistance - car.halfLength;
  for (const path of car.route) {
    for (let i = 0; i < path.stopLines.length; i++) {
      const stopS = path.stopLines[i][0];
      const phase = path.stopLines[i][1];
      const gap = base + stopS;
      if (car.isJammed || gap < -0.6 || gap > 45 || (junction && gap >= junction.line - 0.1)) {
        continue;
      }
      const lightState = trafficLightState(time, phase);
      const grant = lightState != 2 && car.grants.find((grant: Grant) => grant.crossingPaths.includes(path) || grant.approach === path);
      if (grant) {
        if (
          gap < (car.speed < 1 ? -0.3 : 0.5) ||
          car.speed * car.speed > max(1, 2 * 4.1 * gap) ||
          grant.crossingPaths.includes(car.currentPath) ||
          (car.grants.some((grant: Grant) => grant.crossingPaths.includes(car.currentPath)) && stopS < car.halfLength * 2 + 3)
        ) {
          continue;
        }
        revokeGrant(car, grant);
        accel = min(accel, stopAccel(car, pace, gap, 0.5));
        continue;
      }
      if (lightState != 2 && car.speed * car.speed < 2 * (lightState ? 4.2 : 7) * max(0.1, gap)) {
        accel = min(accel, stopAccel(car, pace, gap, 0.5));
        if (gap < 14) {
          car.isWaitingLight = 1;
        }
      }
    }
    base += path.len;
    if (base > 50) {
      break;
    }
  }
  return accel;
};

/** как тормозить перед перекрёстком и светофором */
export const brakeForJunctions = (car: TrafficCar, pace: Pace, time: number) => {
  if (pace.isMotorcade) {
    const junction = car.nextJunction;
    return junction && car.waitReason == 'busy' && car.speed * car.speed < 14 * max(0.3, junction.distance)
      ? stopAccel(car, pace, junction.distance - 0.4, 0.5)
      : NO_LIMIT;
  }
  return min(junctionAccel(car, pace, time), stopLineAccel(car, pace, time));
};
