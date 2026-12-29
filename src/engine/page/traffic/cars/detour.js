import { cityEnabled } from '../../../shared/driving/enabled.js';
import { laneOffset } from '../lanes.js';
import { routePoint } from './car-position.js';

const { sin, cos, max } = Math;

/** следит за начатым объездом и возвращает машину в полосу, когда помеха позади */
const continueDetour = (car) => {
  const obstacle = car.ob;
  const dx = obstacle.x - car.x;
  const dy = obstacle.y - car.y;
  const ahead = dx * sin(car.yaw) + dy * cos(car.yaw);
  const isStill = obstacle.o.still || obstacle.o.dw > 0 || (obstacle.o.v || 0) < 0.4;
  if (obstacle.o.bd) {
    car.ob = obstacle.o.bd;
  }
  if (
    car.yl ||
    car.cp.con ||
    ahead < -(obstacle.h + car.hl + 0.6) ||
    (!isStill && ahead > obstacle.h + car.hl + 1) ||
    ((car.obt += 0.07) > 25 && car.v < 0.3)
  ) {
    car.ob = null;
    if (!car.yl || car.yl.run) {
      car.shT = 0;
    }
  }
};

/** свободно ли место, куда машина сместится при объезде: нет ни встречных, ни попутных, ни трамвая */
const isDetourClear = (world, car, blockerBody, sample, ahead, shift, crossesCenter) => {
  for (const other of world.cars) {
    if (other === car || other === blockerBody.o) {
      continue;
    }
    const dx = other.x - car.x;
    const dy = other.y - car.y;
    const ahead2 = dx * sample[3] + dy * sample[4];
    const side = dx * sample[4] - dy * sample[3];
    if (sin(other.yaw) * sample[3] + cos(other.yaw) * sample[4] < -0.3) {
      if (crossesCenter && ahead2 > -6 && ahead2 < ahead + 30 + other.v * 7 && side > -7 && side < 2) {
        return false;
      }
    } else if (
      side < -0.9 &&
      side > shift - other.wd - car.wd - 0.3 &&
      ahead2 > -12 - max(0, other.v - car.v) * 3 &&
      ahead2 < ahead + blockerBody.h + car.hl + 4
    ) {
      return false;
    }
  }
  for (const tram of world.trams()) {
    if (
      tram.sec &&
      tram.sec.some((section) => {
        const dx = section[0] - car.x;
        const dy = section[1] - car.y;
        const ahead2 = dx * sample[3] + dy * sample[4];
        const side = dx * sample[4] - dy * sample[3];
        return ahead2 > -30 && ahead2 < ahead + 45 && side < 0 && side > shift - 2.4;
      })
    ) {
      return false;
    }
  }
  return true;
};

/** объезд стоящей впереди помехи: смещение внутри своей половины дороги либо по пустой встречной */
export const planDetour = (world, car) => {
  if (car.ob) {
    continueDetour(car);
    return;
  }
  const blockerBody = car.bb;
  if (
    !blockerBody ||
    blockerBody.o !== car.bk ||
    car.yl ||
    car.bs ||
    car.cp.con ||
    car.cp.ln < 0 ||
    blockerBody.v > 0.15 ||
    !(blockerBody.o.still || blockerBody.o.dw > 0)
  ) {
    return;
  }
  const lane = car.cp;
  const road = car.r;
  const dx = blockerBody.x - car.x;
  const dy = blockerBody.y - car.y;
  const ahead = dx * sin(car.yaw) + dy * cos(car.yaw);
  if (
    ahead < 0 ||
    ahead > 45 ||
    lane.len - car.at < ahead + blockerBody.h + car.hl + 5 ||
    (car.q && car.q.line < ahead + blockerBody.h + car.hl + 3)
  ) {
    return;
  }
  const sample = routePoint(car, car.s + ahead);
  const side = (blockerBody.x - sample[0]) * sample[4] - (blockerBody.y - sample[1]) * sample[3];
  const shift = side - blockerBody.w - car.wd - 0.35;
  if (shift > -0.25 || (cityEnabled ? -shift + car.wd + .15 > Math.min(2, road.w / (road.L || 1) / 2) : shift < -3.4)) {
    return;
  }
  const laneOffset2 = -laneOffset(road, car.dir, lane.ln) * car.dir;
  const leftEdge = road.ow ? -road.w / 2 + 0.4 : 0;
  const crossesCenter = laneOffset2 + shift - car.wd < leftEdge;
  if (
    !((cityEnabled || road.ow) && crossesCenter) &&
    !(crossesCenter && laneOffset2 + shift - car.wd < -road.w / 2 + 1.2) &&
    isDetourClear(world, car, blockerBody, sample, ahead, shift, crossesCenter)
  ) {
    car.ob = blockerBody;
    car.obt = 0;
    car.shT = shift;
  }
};
