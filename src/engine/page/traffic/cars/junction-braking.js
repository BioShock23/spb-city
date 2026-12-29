import { trafficLightState } from '../signals.js';
import { stopAccel } from './obstacles.js';

const { min, max } = Math;

const NO_LIMIT = 99;

/** отзывает разрешение на проезд перекрёстков, выданное вместе с этим */
export const revokeGrant = (car, revoked) => {
  car.gr = car.gr.filter((grant) => {
    if (grant.Z !== revoked.Z) {
      return true;
    }
    grant.cl.in.delete(car);
    return false;
  });
};

/** торможение перед перекрёстком, на проезд которого ещё нет разрешения */
const junctionAccel = (car, pace, time) => {
  const junction = car.q;
  let accel = NO_LIMIT;
  if (!junction) {
    return accel;
  }
  const stopDistance = junction.sig && junction.line < junction.d ? junction.line : junction.d - 0.4;
  if (junction.red && stopDistance > 7 && car.v > 3) {
    const secondsToGreen = (((junction.ph0 ?? 0) - ((time / 30) % 1) + 2.56) % 1) * 30;
    const glideSpeed = max(3, stopDistance / max(1, secondsToGreen));
    if (car.v > glideSpeed) {
      accel = min(accel, max(-1.7, (glideSpeed - car.v) * 0.6 - 0.3));
    }
  }
  if (car.v * car.v < 2 * 7.5 * max(0.3, stopDistance) || car.v < 2) {
    accel = min(accel, stopAccel(car, pace, stopDistance, 0.5));
    if (stopDistance < 14) {
      car.rd = junction.red;
    }
  } else if (junction.red || junction.d > 0) {
    accel = min(accel, -6.5);
  }
  return accel;
};

/** торможение перед стоп-линиями маршрута на красный и жёлтый */
const stopLineAccel = (car, pace, time) => {
  const junction = car.q;
  let accel = NO_LIMIT;
  let base = -car.s - car.hl;
  for (const path of car.rt) {
    for (let i = 0; i < path.sg.length; i++) {
      const stopS = path.sg[i][0];
      const phase = path.sg[i][1];
      const gap = base + stopS;
      if (car.jam || gap < -0.6 || gap > 45 || (junction && gap >= junction.line - 0.1)) {
        continue;
      }
      const lightState = trafficLightState(time, phase);
      const grant = lightState != 2 && car.gr.find((grant) => grant.Z.includes(path) || grant.st === path);
      if (grant) {
        if (
          gap < (car.v < 1 ? -0.3 : 0.5) ||
          car.v * car.v > max(1, 2 * 4.1 * gap) ||
          grant.Z.includes(car.cp) ||
          (car.gr.some((grant) => grant.Z.includes(car.cp)) && stopS < car.hl * 2 + 3)
        ) {
          continue;
        }
        revokeGrant(car, grant);
        accel = min(accel, stopAccel(car, pace, gap, 0.5));
        continue;
      }
      if (lightState != 2 && car.v * car.v < 2 * (lightState ? 4.2 : 7) * max(0.1, gap)) {
        accel = min(accel, stopAccel(car, pace, gap, 0.5));
        if (gap < 14) {
          car.rd = 1;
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
export const brakeForJunctions = (car, pace, time) => {
  if (pace.isMotorcade) {
    const junction = car.q;
    return junction && car.why == 'busy' && car.v * car.v < 14 * max(0.3, junction.d)
      ? stopAccel(car, pace, junction.d - 0.4, 0.5)
      : NO_LIMIT;
  }
  return min(junctionAccel(car, pace, time), stopLineAccel(car, pace, time));
};
