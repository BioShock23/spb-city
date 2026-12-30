import type { DrivenCar } from '../../../shared/driving/drive.ts';

export const CAR_TOP_SPEED = 50;

/** машина глазами расчёта езды плюс место, качание кузова и уклон */
export interface CarState extends DrivenCar {
  x: number;
  y: number;
  /** высота земли под машиной */
  g: number;
  look: number;
  pitch: number;
  pitchSpeed: number;
  /** крен */
  r: number;
  rollSpeed: number;
  heave: number;
  heaveSpeed: number;
  slopePitch: number;
  slopeRoll: number;
  /** сколько раз машину переставили */
  placement?: number;
}

/** положение и движение машины; короткие имена читают hooks.car, hooks.crash и сценарии, менять их нельзя */
export const createCarState = (): CarState => ({
  x: 0,
  y: 0,
  // курс
  a: 0,
  // скорость вдоль кузова и поперёк
  speed: -0,
  sideSpeed: -0,
  // угол руля
  steerAngle: -0,
  // высота земли под машиной
  g: 0.15,
  look: 0,
  // скорость поворота кузова
  w: -0,
  rpm: 900,
  // передача и время до конца переключения
  gear: 1,
  shiftTime: -0,
  throttle: -0,
  isBraking: 0,
  isHandbrakeOn: 0,
  forwardAcceleration: -0,
  // качание кузова: наклон вперёд, крен, высота, рядом скорость каждого
  pitch: -0,
  pitchSpeed: -0,
  r: -0,
  rollSpeed: -0,
  heave: -0,
  heaveSpeed: -0,
  // уклон дороги
  slopePitch: -0,
  slopeRoll: -0,
});

export type DrivingState = ReturnType<typeof createDrivingState>;

/** память езды между кадрами: взгляд, застревание, последнее свободное место, ограничение скорости */
export const createDrivingState = () => ({
  sinceLookTime: 9,
  lastYaw: 0,
  stuckTime: 0,
  safeX: 0,
  safeY: 0,
  safeHeading: 0,
  safeGround: 0.15,
  safeDistance: 0,
  pedestrianTimer: 0,
  pedestrianAhead: 1000000000,
  speedCapTimer: 0,
  targetSpeedCap: 0,
  lastBumpCell: 0,
  hasSteeredIntoTurn: 0,
});
