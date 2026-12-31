import { placeCar } from './car-position.ts';
import type { BodyOwner, TrafficBody } from './bodies.ts';
import type { Flag } from '../../../shared/math/scalar.ts';
import type { CarPath } from './path-geometry.ts';
import type { Road } from '../../../shared/city/decode/roads-and-water.ts';
import type { GraphArc } from './road-nodes.ts';
import type { Grant } from './junction-grants.ts';
import type { Junction } from './junction-approach.ts';
import type { StreetTram } from '../trams.ts';
import type { TrafficState, TrafficWorld } from '../cars.ts';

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
  collisionBody?: TrafficBody;
  /** прошлое место для смаза движения */
  motionTrack?: number[];
}

/** перестроение: смещение на новой полосе убывает с расстоянием */
export interface LaneChange {
  start: number;
  length: number;
  offset: number;
}

/** уступает кортежу; run: ехать вперёд, а не прижиматься */
export interface SirenYield {
  elapsed: number;
  run?: Flag;
}

/** остановка, к которой подъезжает машина */
export interface PlannedStop {
  stopDistance: number;
  sideShift: number;
  id: number;
}

/** машина потока со всем, что нужно водителю */
export interface TrafficCar extends StreetCar {
  spawnId?: number;
  routeSeed?: number;
  stoppingAt?: CarPath|null;
  stoppedAt?: number|null;
  id: number;
  route: CarPath[];
  /** расстояние от начала route[0] */
  routeDistance: number;
  currentPath: CarPath;
  /** расстояние по currentPath */
  at: number;
  r: Road;
  dir: number;
  arc?: GraphArc;
  laneIndex: number;
  /** маршрут, заданный извне: направление и угол поворота */
  next?: (lane: CarPath) => NextArc | null;
  grants: Grant[];
  nextJunction?: Junction | null;
  waitReason?: string;
  junctionWaitTime: number;
  stoppedTime: number;
  acceleration: number;
  decidedAcceleration: number;
  finalSpeed: number;
  speedFactor: number;
  savedSpeedFactor: number;
  /** боковое смещение от полосы */
  sideShift: number;
  targetShift: number;
  shiftSpeed: number;
  change?: LaneChange | null;
  /** раньше этого времени не перестраивается */
  cooldown?: number;
  blocker?: BodyOwner | null;
  blockerBody?: TrafficBody;
  yieldsTo?: TrafficCar | StreetTram;
  detourObstacle?: TrafficBody | null;
  detourTime: number;
  isWalkerAhead: Flag;
  yieldedWalkerAt: number;
  isWaitingLight: Flag;
  lastStepAt: number;
  busStop?: PlannedStop | null;
  dwellTime: number;
  departDelays: number;
  /** последняя пройденная остановка */
  last?: number;
  convoySpeed: number;
  /** сколько машина кортежа стоит */
  stuckTime?: number;
  sirenYield?: SirenYield | null;
  isJammed?: Flag;
  /** 1: маршрут некуда продолжить */
  end?: Flag;
  /** 1: доехала до конца маршрута */
  gone?: Flag;
  previousSpeed: number;
  previousYaw: number;
  smoothAcceleration: number;
  smoothYawRate: number;
  bodySway?: number[];
  roadCell: number;
  wasOnTramTrack?: Flag;
  steerAngle: number;
  brakeLight: number;
  turnSignalTimer: number;
  turnSignal: number;
  lastWheelX: number;
  lastWheelY: number;
  wheelRoll: number;
  isTrolleybus?: Flag;
  /** место до сдвига на время отрисовки */
  savedX?: number;
  savedY?: number;
}

export type NextArc = [arc: GraphArc, turnAngle: number];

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
export const createCar = (traffic: TrafficState, world: TrafficWorld, lane: CarPath, s: number, options: Partial<TrafficCar> = {}) => {
  const colorSeed = options.colorSeed ?? random();
  const car: TrafficCar = {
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
    kind: undefined!,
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
