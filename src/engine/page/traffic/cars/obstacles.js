import { clamp } from '../../../shared/math/scalar.js';
import { busStopShift } from './bus-stops.js';
import { routePoint } from './car-position.js';
import { BYSTANDER, WAITING_WALKER } from './walkers-ahead.js';

const { sin, cos, atan2, min, max, abs } = Math;

/** ускорение, при котором машина держит дистанцию до едущего впереди */
const followAccel = (car, pace, gap, leaderSpeed, minGap, headway) => {
  const desiredGap = minGap + max(0, car.v * headway + (car.v * (car.v - leaderSpeed)) / 5.2);
  return min(pace.freeAccel, pace.maxAccel * (1 - (desiredGap / max(0.35, gap)) ** 2));
};

/** ускорение для остановки через distance метров, 99 означает, что тормозить рано */
export const stopAccel = (car, pace, distance, minGap) =>
  distance < 48 ? (distance < 0.25 ? -5 : followAccel(car, pace, distance, 0, minGap, 0.35)) : 99;

const walkerPredictTimes = [1.5, 0.8, 0];

/** обе машины сворачивают на одну полосу, и другая уже ближе к ней */
const isMergingAhead = (car, body, connector) => {
  const otherPath = body.o.cp;
  const otherConnector = otherPath && (otherPath.con ? otherPath : body.o.rt[body.o.rt.indexOf(otherPath) + 1]);
  return (
    otherConnector &&
    connector &&
    (otherConnector === otherPath || (body.v > 2 && !connector.cl)) &&
    otherConnector.con &&
    otherConnector !== connector &&
    otherConnector.a === connector.a &&
    otherConnector.ln === connector.ln &&
    otherConnector.len - (otherConnector === otherPath ? body.o.at : body.o.at - otherPath.len) <
      connector.len - (connector === car.cp ? car.at : car.at - car.cp.len) + (body.o.id < car.id ? 2 : -2) &&
    cos(body.yaw - car.yaw) > 0.5
  );
};

/** кузова и пешеходы рядом с машиной, которые могут помешать */
const collectNearby = (traffic, car, connector, range, foundBodies, foundWalkers) => {
  const { bodies, walkers, bystanders } = traffic;
  foundBodies.length = 0;
  foundWalkers.length = 0;
  const rangeSq = (range + 9) ** 2;
  const hx = sin(car.yaw);
  const hy = cos(car.yaw);
  const minAhead = (car.cp.con && abs(car.cp.turn) > 1) || (connector && connector.con && abs(connector.turn) > 1) ? -99 : -car.hl - 1.5;
  for (const body of traffic.flow ? traffic.flow.near(car, range + 12) : bodies) {
    if (body.o === car || abs(body.z - car.z) > 2.4) {
      continue;
    }
    const dx = body.x - car.x;
    const dy = body.y - car.y;
    if (
      dx * dx + dy * dy < rangeSq + (body.h > 3 ? 60 : 0) &&
      dx * hx + dy * hy > minAhead - body.h &&
      !(
        car.ws > 2 &&
        body.o.bk === car &&
        body.o.ws > 2 &&
        (cos(body.yaw - car.yaw) < -0.5
          ? car.ws > 5 && car.id < body.o.id && abs(dx * hy - dy * hx) > 1.5
          : car.why != 'red' && dx * hx + dy * hy < 0)
      )
    ) {
      foundBodies.push(body);
    }
  }
  for (const walker of walkers) {
    const dx = walker[0] - car.x;
    const dy = walker[1] - car.y;
    if (dx * dx + dy * dy < rangeSq && abs(walker[4] - car.z) < 2) {
      foundWalkers.push(walker);
    }
  }
  if (car.cp.con || car.cp.len - car.at < range) {
    for (const walker of bystanders) {
      const dx = walker[0] - car.x;
      const dy = walker[1] - car.y;
      if (dx * dx + dy * dy < 190 && abs(walker[6] - car.z) < 2) {
        foundWalkers.push(walker);
      }
    }
  }
};

/** обзор водителя: что мешает на маршруте и как из-за этого тормозить */
export function createObstacleScan(traffic) {
  const probeSample = [0, 0, 0, 0, 0];
  const bodies = [];
  const walkers = [];

  /** расстояние до пешехода, если он сейчас или вот-вот окажется на пути, иначе бесконечность */
  const walkerGapAt = (car, walker, reach, px, py, isMotorcade) => {
    const kind = walker[5];
    for (let i = kind ? 2 : 0; i < 3; i++) {
      const predictTime = walkerPredictTimes[i];
      const dx = walker[0] + walker[2] * predictTime - px;
      const dy = walker[1] + walker[3] * predictTime - py;
      if (dx * dx + dy * dy < (car.wd + (kind == BYSTANDER ? 0.25 : 0.85)) ** 2) {
        if (kind == WAITING_WALKER) {
          const isTooLateToYield = car.v * car.v > 6.4 * (reach - car.hl - 1.6) + 1;
          if (isMotorcade || isTooLateToYield) {
            return Infinity;
          }
          car.zb = traffic.simTime;
        }
        return reach - car.hl - 0.6;
      }
    }
    return Infinity;
  };

  /** проходит маршрут вперёд шагами и возвращает ускорение с учётом помех, запоминая, кто впереди */
  return function accelForObstacles(car, accel, pace) {
    const { isMotorcade, range } = pace;
    const connector = car.cp.con ? car.cp : car.rt[car.rt.indexOf(car.cp) + 1];
    collectNearby(traffic, car, connector, range, bodies, walkers);
    if (!isMotorcade && traffic.flow && bodies.length) accel = traffic.flow.merge(car, connector, bodies, accel);
    car.ph = 0;
    if (!bodies.length && !walkers.length) {
      return accel;
    }
    let walkerGap = Infinity;
    for (let reach = car.hl * 0.75; reach < range + car.hl; reach += 1.2) {
      const sample = routePoint(car, car.s + reach, probeSample);
      let shift = car.change ? traffic.flow.shift(car.change, car.s + reach) : car.sh;
      if (car.ob && car.v > 0.3) {
        shift += clamp(car.shT - car.sh, -0.17 * (reach - car.hl * 0.75), 0.17 * (reach - car.hl * 0.75));
      }
      if (car.bs) {
        shift += busStopShift(car, car.s + reach);
      }
      const px = sample[0] + sample[4] * shift;
      const py = sample[1] - sample[3] * shift;
      for (let i = bodies.length - 1; i >= 0; i--) {
        const body = bodies[i];
        const broadRadius = body.h + car.wd + body.w + 1.1;
        if (abs(body.x - px) > broadRadius || abs(body.y - py) > broadRadius) {
          continue;
        }
        const isMerging = !isMotorcade && isMergingAhead(car, body, connector);
        const clearance = car.wd + body.w + (isMotorcade ? -0.04 : isMerging ? 1.1 : 0.16 + 0.5 * abs(sin(body.yaw - car.yaw)));
        if (!(abs(body.x - px) > body.h + clearance || abs(body.y - py) > body.h + clearance)) {
          for (let k = 0; k < body.L.length; k += 2) {
            const dx = body.L[k] - px;
            const dy = body.L[k + 1] - py;
            if (dx * dx + dy * dy >= clearance * clearance) {
              continue;
            }
            const alongOffset = dx * sample[3] + dy * sample[4];
            if (reach < car.hl + 0.5 && alongOffset < 0.3 && isMerging && body.v > 2 && !connector.cl) {
              accel = min(accel, (body.v - 1.5 - car.v) * 1.5);
            }
            if (
              (reach < car.hl + 0.5 && alongOffset < 0.3) ||
              (body.gh && (isMotorcade || cos(body.yaw - atan2(sample[3], sample[4])) > 0.75 || reach - car.hl < (car.v * car.v) / 12))
            ) {
              continue;
            }
            const gap = reach + max(0, alongOffset) - body.w - car.hl;
            const headingCos = cos(body.yaw - atan2(sample[3], sample[4]));
            const leaderSpeed = traffic.flow ? traffic.flow.speed(body, sample[3], sample[4]) : max(0, (body.v || 0) * headingCos);
            if (!(!body.o.player && body.o.cv === undefined && headingCos < -0.3 && body.v > 0.5 && gap > 12 && !isMotorcade)) {
              const limit = traffic.flow && !isMotorcade ?
                traffic.flow.follow(car, pace.freeAccel, pace.maxAccel, gap, leaderSpeed, isMerging) : followAccel(
                car,
                pace,
                gap,
                leaderSpeed,
                isMotorcade && body.o.cv !== undefined ? 4.5 : 1.9,
                isMotorcade ? 0.32 : 1.15,
              );
              if (limit < accel) {
                accel = limit;
                car.bk = body.o;
                car.bb = body;
              }
            }
            bodies.splice(i, 1);
            break;
          }
        }
      }
      for (const walker of walkers) {
        walkerGap = min(walkerGap, walkerGapAt(car, walker, reach, px, py, isMotorcade));
      }
      if (!bodies.length && !walkers.length) {
        break;
      }
    }
    if (walkerGap < Infinity) {
      accel = min(accel, stopAccel(car, pace, walkerGap, 1.4));
      car.ph = 1;
    }
    return accel;
  };
}
