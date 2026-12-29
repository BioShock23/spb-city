import { clamp } from '../../../shared/math/scalar.js';
import { busStopShift } from './bus-stops.js';
import { samplePath } from './path-geometry.js';

const { atan2, min, max, abs } = Math;

const frontSample = [0, 0, 0, 0, 0];

const rearSample = [0, 0, 0, 0, 0];

export const currentPath = (car) => car.cp || car.rt[0];

/** точка маршрута на расстоянии s от начала его первого пути */
export const routePoint = (car, s, out) => {
  let i = 0;
  const route = car.rt;
  for (; i < route.length - 1 && s > route[i].len;) {
    s -= route[i].len;
    i++;
  }
  return samplePath(route[i], s, out);
};

/** ставит кузов на маршрут: передняя и задняя оси едут каждая по своей точке */
export const placeCar = (car) => {
  const halfWheelbase = car.bus ? 2.9 : 1.35;
  const front = routePoint(car, car.s + halfWheelbase, frontSample);
  const rear = routePoint(car, car.s - halfWheelbase, rearSample);
  let frontShift = car.sh;
  let rearShift = car.sh;
  if (car.bs) {
    frontShift += busStopShift(car, car.s + halfWheelbase);
    rearShift += busStopShift(car, car.s - halfWheelbase);
  }
  if (car.shv) {
    const skew = clamp(car.shv / max(car.v, 1.2), -0.35, 0.35) * halfWheelbase;
    frontShift += skew;
    rearShift -= skew;
  }
  const frontX = front[0] + front[4] * frontShift;
  const frontY = front[1] - front[3] * frontShift;
  const rearX = rear[0] + rear[4] * rearShift;
  const rearY = rear[1] - rear[3] * rearShift;
  car.x = (frontX + rearX) / 2;
  car.y = (frontY + rearY) / 2;
  car.yaw = atan2(frontX - rearX, frontY - rearY);
  car.z = (front[2] + rear[2]) / 2;
  car.pt = atan2(front[2] - rear[2], 2 * halfWheelbase);
};

/** плавно сдвигает машину вбок к нужному смещению от полосы */
const shiftSideways = (car, dt) => {
  const maxStep = max(car.v * 0.2, car.yl ? 0.25 : 0.12) * dt;
  const step = clamp(car.shT - car.sh, -maxStep, maxStep);
  car.sh += step;
  car.shv += (step / dt - car.shv) * min(1, dt * 2.5);
  if (!step && abs(car.shv) < 0.01) {
    car.shv = 0;
  }
};

/** убирает из маршрута пройденные пути */
const dropPassedPaths = (car) => {
  for (; car.rt.length > 1 && car.s - car.hl - 5 > car.rt[0].len;) {
    car.s -= car.rt[0].len;
    if (car.bs) {
      car.bs.o -= car.rt[0].len;
    }
    car.rt.shift();
  }
};

/** находит, на каком пути маршрута машина сейчас, и останавливает её в конце последнего */
const locateOnRoute = (car) => {
  let along = car.s;
  let i = 0;
  for (; i < car.rt.length - 1 && along > car.rt[i].len;) {
    along -= car.rt[i].len;
    i++;
  }
  const path = car.rt[i];
  car.cp = path;
  car.at = along;
  car.r = path.a.r;
  car.arc = path.a;
  car.dir = path.a.d;
  car.ln = path.ln;
  if (car.end && i == car.rt.length - 1 && along > path.len - car.hl - 1) {
    car.s -= along - (path.len - car.hl - 1);
    car.v = 0;
    car.gone = 1;
  }
};

/** продвигает машину по маршруту за шаг */
export const advanceCar = (car, dt, flow) => {
  car.s += car.v * dt;
  if (!flow?.moving(car, dt) && (car.sh !== car.shT || car.shv)) {
    shiftSideways(car, dt);
  }
  dropPassedPaths(car);
  locateOnRoute(car);
  placeCar(car);
  if (car.v < 0.3) {
    car.ws += dt;
    if (car.q) {
      car.wq += dt;
    }
  } else if (car.v > 2) {
    car.ws = 0;
    car.wq = 0;
  }
};
