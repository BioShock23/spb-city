// @ts-nocheck
import { placeCar } from './car-position.ts';

const { random } = Math;

/** машина в потоке, каким её видят остальные: где стоит, куда смотрит, как едет */
export interface StreetCar {
  x: number;
  y: number;
  z: number;
  yaw: number;
  pitch: number;
  speed: number;
  halfLength: number;
  halfWidth: number;
  /** модель, у машин подвоза и автобусов свои номера */
  kind: number;
  colorSeed: number;
  bus: number;
  big?: number;
  long?: number;
  wide?: number;
  /** место в кортеже */
  convoyPlace?: number;
  /** тело для столкновений и отброса */
  collisionBody?: unknown;
  /** прошлое место для смаза движения */
  motionTrack?: number[];
}

/** машина, которая стоит: на стоянке, в бою, после аварии, у другого игрока */
export interface StandingCar {
  x: number;
  y: number;
  /** высота осей над землёй вычтена: дорога на 0.15 выше */
  z: number;
  yaw: number;
  kind: number;
  colorSeed: number;
  lit: number;
  /** 0: не рисуется и не мешает */
  on: number;
  /** общая машина боя: авария её не уносит */
  anchored?: boolean;
  number?: number;
  isBodyHidden?: boolean;
  speed?: number;
  big?: number;
  long?: number;
  wide?: number;
  /** тело после удара */
  body?: unknown;
}

/** обычная скорость по классу дороги, метры в секунду */
export const carSpeedByClass = [16, 13, 10.5, 7.5, 9];

const halfLengthByModel = [2.25, 2.25, 2.05, 2.8, 2.8, 2.25, 2.2, 2.25, 2.33, 2.05, 2.25, 2.05, 3.3, 3.3];
halfLengthByModel[26] = 2.45;
halfLengthByModel[27] = 2.8;
halfLengthByModel[28] = 2.2;
halfLengthByModel[29] = 2.37;
halfLengthByModel[30] = 1.88;

/**
 * Запись машины. Все поля заведены сразу, чтобы у машин был один скрытый класс.
 * Где едет: route пути, routeDistance расстояние от начала route[0], at расстояние по currentPath, r дорога.
 * Помехи: blocker кто впереди, yieldsTo кого пропускает, detourObstacle кого объезжает.
 * last: последняя пройденная остановка.
 */
export const createCar = (traffic, world, lane, s, options = {}) => {
  const colorSeed = options.colorSeed ?? random();
  const car = {
    colorSeed,
    route: [lane],
    routeDistance: s,
    grants: [],
    speed: -0,
    acceleration: -0,
    bus: -0,
    halfLength: 2.25,
    halfWidth: 0.95,
    sideShift: -0,
    targetShift: -0,
    shiftSpeed: -0,
    z: -0,
    stoppedTime: -0,
    junctionWaitTime: -0,
    yaw: -0,
    x: -0,
    y: -0,
    currentPath: lane,
    at: s,
    dir: lane.a.direction,
    r: lane.a.r,
    speedFactor: 0.86 + colorSeed * 0.28,
    id: traffic.nextId++,
    kind: undefined,
    pitch: -0,
    collisionBody: undefined,
    blocker: null,
    blockerBody: undefined,
    yieldsTo: undefined,
    detourObstacle: undefined,
    detourTime: -0,
    nextJunction: undefined,
    waitReason: undefined,
    isWalkerAhead: -0,
    isWaitingLight: 0,
    decidedAcceleration: NaN,
    finalSpeed: -0,
    arc: undefined,
    laneIndex: 0,
    lastStepAt: 0,
    busStop: undefined,
    dwellTime: -0,
    departDelays: 0,
    last: undefined,
    yieldedWalkerAt: -0,
    convoyPlace: undefined,
    convoySpeed: -0,
    savedSpeedFactor: -0,
    sirenYield: undefined,
    isJammed: undefined,
    end: undefined,
    gone: undefined,
    big: undefined,
    long: undefined,
    wide: undefined,
    next: undefined,
    previousSpeed: NaN,
    previousYaw: NaN,
    smoothAcceleration: -0,
    smoothYawRate: -0,
    bodySway: undefined,
    roadCell: -0,
    wasOnTramTrack: undefined,
    steerAngle: 0,
    brakeLight: -0,
    turnSignalTimer: -0,
    turnSignal: 0,
    lastWheelX: -0,
    lastWheelY: -0,
    wheelRoll: -0,
    isTrolleybus: undefined,
    ...options,
  };
  car.kind ??= world.randomCarModel(colorSeed);
  if (!options.halfLength) {
    car.halfLength = car.bus ? 5.8 : halfLengthByModel[car.kind];
  }
  if (car.bus) {
    car.halfWidth = 1.27;
  } else if (car.kind == 3 || car.kind == 4 || car.kind == 6 || car.kind == 27) {
    car.halfWidth = 1.02;
  } else if (car.kind == 12 || car.kind == 13) {
    car.halfWidth = 1.12;
  }
  placeCar(car);
  return car;
};
