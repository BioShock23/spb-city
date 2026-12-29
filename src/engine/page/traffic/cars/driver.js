import { clamp } from '../../../shared/math/scalar.js';
import { findBusStop } from './bus-stops.js';
import { carSpeedByClass } from './car-record.js';
import { planDetour } from './detour.js';
import { brakeForJunctions } from './junction-braking.js';
import { createObstacleScan, stopAccel } from './obstacles.js';
import { sirenYieldAccel } from './siren-yield.js';

const { sin, cos, min, max } = Math;

const NO_LIMIT = 99;

const MINIBUS_MODEL = 4;

/** торможение перед поворотами маршрута */
const bendAccel = (car, range) => {
  let accel = NO_LIMIT;
  let base = -car.s;
  for (const path of car.rt) {
    for (let i = 0; i < path.lim.length; i++) {
      const limitS = path.lim[i][0];
      const limitSpeed = path.lim[i][1];
      const gap = path.con ? base + limitS - 1.5 : base + limitS - 3;
      if (!(gap < (path.con ? -3.5 : -6))) {
        if (car.v > limitSpeed) {
          const decel = (car.v * car.v - limitSpeed * limitSpeed) / (2 * max(0.5, gap));
          if (gap <= 0) {
            accel = min(accel, -2.6);
          } else if (decel > 1.3) {
            accel = min(accel, -decel);
          }
        } else if (gap <= 0) {
          accel = min(accel, (limitSpeed - car.v) * 1.6);
        }
      }
    }
    base += path.len;
    if (base > range) {
      break;
    }
  }
  return accel;
};

/** не проезжает мимо открытых дверей трамвая */
const tramDoorAccel = (car, pace, tramDoorZones) => {
  let accel = NO_LIMIT;
  for (const zone of tramDoorZones) {
    const dx = car.x - zone[0];
    const dy = car.y - zone[1];
    const along = dx * zone[2] + dy * zone[3];
    const side = dx * zone[3] - dy * zone[2];
    if (side > 1.4 && side < 9 && along < -car.hl && along > -car.hl - 26 && sin(car.yaw) * zone[2] + cos(car.yaw) * zone[3] > 0.7) {
      const gap = -along - car.hl;
      if (car.v * car.v < 2 * 5.5 * gap || gap < 3) {
        accel = min(accel, stopAccel(car, pace, gap, 0.6));
      }
    }
  }
  return accel;
};

/** торможение перед концом маршрута, который некуда продолжить */
const routeEndAccel = (car, pace) => {
  let remaining = -car.s - car.hl;
  for (const path of car.rt) {
    remaining += path.len;
  }
  return stopAccel(car, pace, remaining - 0.6, 0.5);
};

/** едет ли рядом сзади машина, которую надо пропустить, отъезжая от остановки */
const isPassedFromBehind = (car, cars) =>
  cars.some((other) => {
    if (other === car || other.v < 1.5) {
      return false;
    }
    const dx = other.x - car.x;
    const dy = other.y - car.y;
    const ahead = dx * sin(car.yaw) + dy * cos(car.yaw);
    const side = dx * cos(car.yaw) - dy * sin(car.yaw);
    return ahead < car.hl && ahead > -22 && side < 1 && side > -3.6 && cos(other.yaw - car.yaw) > 0.7;
  });

/** подъезд к остановке, стоянка на ней и отъезд */
const busStopAccel = (car, accel, pace, dt, cars) => {
  const toBusStop = car.bs.o - car.s;
  if (car.dw === 0) {
    if (toBusStop < 0.9 && car.v < 0.25) {
      car.dw = car.bus ? 7 + car.c * 4 : 3 + car.c * 2;
    } else if (toBusStop > -1) {
      accel = min(accel, stopAccel(car, pace, toBusStop + 0.35, 0.3));
    }
  } else if (car.dw > 0) {
    accel = -3;
    car.dw -= dt * 2;
    if (car.dw <= 0) {
      if ((car.dx = (car.dx || 0) + 1) < 5 && isPassedFromBehind(car, cars)) {
        car.dw = 1.2;
      } else {
        car.dw = -1;
        car.dx = 0;
      }
    }
  }
  if (toBusStop < -24 || (car.dw == 0 && toBusStop < -2)) {
    car.last = car.bs.id;
    car.bs = null;
  }
  return accel;
};

/** доводит скорость до решения водителя: ускорение меняется плавно, резкое торможение срабатывает сразу */
const applyAccel = (car, accel, dt) => {
  accel = clamp(accel, -7.5, 2.4);
  car.ac += clamp(accel - car.ac, -26 * dt, (car.ac < 0 ? 14 : 4) * dt);
  if (accel < -3) {
    car.ac = min(car.ac, accel * 0.8);
  }
  car.v += car.ac * dt;
  if (car.v < 0.02 && accel <= 0.05) {
    car.v = 0;
    car.ac = min(0, car.ac);
  }
  car.v = max(0, car.v);
  car.nv = car.v;
};

/** водитель: раз в два шага решает, с каким ускорением ехать */
export function createDriver({ traffic, world }) {
  const accelForObstacles = createObstacleScan(traffic);
  const pace = { isMotorcade: false, freeAccel: 0, maxAccel: 0, range: 0 };

  const updatePace = (car) => {
    const isMotorcade = car.cv !== undefined;
    const maxAccel = isMotorcade ? 3.4 : car.bus ? 1.7 : 2.3;
    const desiredSpeed = isMotorcade
      ? car.vm * (car.cv ? 1.2 : 1)
      : min(99, carSpeedByClass[car.r.c] * car.vk * (car.yl && car.yl.run ? 1.5 : 1)) * (traffic.weather.win > 0.5 ? 0.82 : 1);
    pace.isMotorcade = isMotorcade;
    pace.maxAccel = maxAccel;
    pace.freeAccel = max(-2, maxAccel * (1 - (car.v / max(0.1, desiredSpeed)) ** 4));
    pace.range = traffic.flow ? min(66, 8 + car.v * 1.6 + (car.v * car.v) / 4.4) : min(48, 8 + car.v * 1.4 + (car.v * car.v) / 4.4);
  };

  const decideAccel = (car, dt) => {
    const { isMotorcade } = pace;
    car.bk = null;
    let accel = min(pace.freeAccel, bendAccel(car, pace.range));
    accel = accelForObstacles(car, accel, pace);
    if (!isMotorcade) {
      if (!car.change && (car.ob || (car.bk && car.v < 9))) {
        planDetour(world, car);
      }
      accel = min(accel, tramDoorAccel(car, pace, traffic.tramDoorZones));
    }
    car.rd = 0;
    if (car.end) {
      accel = min(accel, routeEndAccel(car, pace));
    }
    accel = min(accel, brakeForJunctions(car, pace, traffic.time));
    if ((car.bus || car.k == MINIBUS_MODEL) && !isMotorcade) {
      if (!car.bs) {
        findBusStop(car);
      }
      if (car.bs) {
        accel = busStopAccel(car, accel, pace, dt, world.cars);
      }
    }
    if (car.yl) {
      accel = min(accel, sirenYieldAccel(car));
    }
    return accel;
  };

  return function driveCar(car, dt) {
    updatePace(car);
    const { isMotorcade } = pace;
    const hasDecision = car.a0 === car.a0;
    if (!((traffic.frameCount + car.id) & 1) || isMotorcade || !hasDecision) {
      car.a0 = decideAccel(car, dt);
    }
    let accel = car.a0;
    if (car.mel > 0) {
      car.mel -= dt;
      accel = min(accel, car.v > (isMotorcade ? 6 : 2) ? -4.2 : -0.1);
    }
    applyAccel(car, accel, dt);
  };
}
