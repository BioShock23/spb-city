import { clamp, wrapAngle } from '../../../shared/math/scalar.ts';
import type { DrawnCar } from './cars.ts';

const { abs, sin } = Math;

/** толчок кузова на стыке клеток дороги: чаще всего на трамвайных рельсах, изредка на ямах */
const joltOnRoad = (car: DrawnCar, springs: number[], speed: number, isOnTramTrack: (x: number, y: number) => boolean) => {
  const roadCell = Math.floor(car.x / 2.6) * 7919 + Math.floor(car.y / 2.6);
  if (roadCell === car.roadCell) {
    return;
  }
  car.roadCell = roadCell;
  const noise = abs(sin(roadCell * 12.9898) * 43758.5453) % 1;
  const onTramTrack = isOnTramTrack(car.x, car.y);
  if (speed > 1.5 && (onTramTrack !== car.wasOnTramTrack || noise < 0.05)) {
    const jolt = Math.min(1, speed / 9) * (onTramTrack !== car.wasOnTramTrack ? 0.9 : 0.7);
    springs[5] -= 0.42 * jolt;
    springs[1] += 0.32 * jolt * (((noise * 20) % 1) - 0.3);
    springs[3] += 0.3 * jolt * (((noise * 40) % 1) - 0.5);
  }
  car.wasOnTramTrack = onTramTrack;
};

/** пружины по трём осям: пары из наклона и его скорости */
const stepSprings = (springs: number[], targets: number[], dt: number) => {
  const stepCount = Math.ceil(dt / 0.02);
  for (let step = 0; step < stepCount; step++) {
    const stepTime = dt / stepCount;
    for (let axis = 0; axis < 3; axis++) {
      springs[axis * 2 + 1] +=
        ((targets[axis] - springs[axis * 2]) * (axis == 2 ? 150 : 85) - springs[axis * 2 + 1] * (axis == 2 ? 9 : 7.5)) * stepTime;
      springs[axis * 2] += springs[axis * 2 + 1] * stepTime;
    }
  }
};

/** в какую сторону мигать: по повороту на перекрёстке, иначе по смене полосы */
const wantedTurnSide = (car: DrawnCar) => {
  let turnSide = 0;
  if (car.currentPath && car.currentPath.isConnector) {
    turnSide = car.currentPath.turn || 0;
  } else if (car.nextJunction && car.nextJunction.distance < 38) {
    turnSide = car.nextJunction.turnAngle || 0;
  }
  if (!turnSide) {
    if (car.shiftSpeed! > 0.25 || car.busStop) {
      turnSide = -1;
    } else if (car.shiftSpeed! < -0.25) {
      turnSide = 1;
    }
  }
  return turnSide;
};

const updateSignals = (car: DrawnCar, speed: number, acceleration: number, dt: number) => {
  car.brakeLight =
    acceleration < -0.9 || speed < 0.25 ? Math.min(0.35, (car.brakeLight || 0) + dt * 3) : Math.max(0, (car.brakeLight || 0) - dt);
  if ((car.turnSignalTimer = (car.turnSignalTimer || 0) - dt) < 0) {
    car.turnSignalTimer = 0.2;
    const turnSide = wantedTurnSide(car);
    car.turnSignal = turnSide > 0.45 ? 2 : turnSide < -0.45 ? 4 : 0;
  }
};

/** качает кузов от разгона, поворота и неровностей, поворачивает колёса, включает стопы и поворотники */
export const updateSuspension = (car: DrawnCar, dt: number, isOnTramTrack: (x: number, y: number) => boolean) => {
  if (!(dt > 0)) {
    return;
  }
  const speed = car.speed || 0;
  const acceleration = clamp((speed - (car.previousSpeed! >= 0 ? car.previousSpeed! : speed)) / dt, -7, 5);
  const yawRate = car.previousYaw! > -99 ? wrapAngle(car.yaw - car.previousYaw!) / dt : 0;
  car.previousSpeed = speed;
  car.previousYaw = car.yaw;
  const blend = 1 - Math.exp(-dt * 9);
  car.smoothAcceleration = (car.smoothAcceleration || 0) + (acceleration - (car.smoothAcceleration || 0)) * blend;
  car.smoothYawRate = (car.smoothYawRate || 0) + (clamp(yawRate, -1.2, 1.2) - (car.smoothYawRate || 0)) * blend;
  const springs = car.bodySway || (car.bodySway = [0, 0, 0, 0, 0, 0]);
  const softness = car.bus ? 0.6 : 1;
  const springTargets = [
    clamp(-car.smoothAcceleration * 0.0115, -0.045, 0.075) * softness,
    clamp(car.smoothYawRate * speed * 0.0135, -0.07, 0.07) * softness,
    0,
  ];
  joltOnRoad(car, springs, speed, isOnTramTrack);
  stepSprings(springs, springTargets, dt);
  const steerTarget = speed > 0.4 ? clamp(Math.atan((2.7 * car.smoothYawRate) / Math.max(1.2, speed)), -0.6, 0.6) : car.steerAngle || 0;
  car.steerAngle = (car.steerAngle || 0) + (steerTarget - (car.steerAngle || 0)) * Math.min(1, dt * 6);
  updateSignals(car, speed, acceleration, dt);
};
