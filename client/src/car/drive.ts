import { clamp } from '../shared/math.ts';
import { approach, lerp } from '../shared/smoothing.ts';
import { createCurve } from './curve.ts';
import { chooseDirection, createDrivetrain, IDLE, REDLINE, turnEngine, turnGearbox } from './drivetrain.ts';
import { createWheels, loadWheel, SPRING, TRAVEL, WHEEL_RADIUS } from './wheels.ts';
import type { DriveInput, DriveState, DrivenCar, ShiftEvent } from '../engine/shared/driving/drive.ts';
import type { Controls, Traction } from './drivetrain.ts';

/** кузов на подвеске */
export type CarBody = ReturnType<typeof createBody>;

type Forces = ReturnType<typeof sumForces>;

export { IDLE, REDLINE, WHEEL_RADIUS };

const STEP = 0.01;
const GRAVITY = 9.81;
const INERTIA = { yaw: 1.563, pitch: 1.475, roll: 0.354 };
const LINEAR_DAMPING = 0.02;
const ANGULAR_DAMPING = 0.35;
const DOWNFORCE = 2;
const STEER_LIMIT = (36 * Math.PI) / 180;
const STEER_RATE = 0.055;
const SPIN_ASSIST = { force: 1.2, speed: 1.6 };
const REST = TRAVEL * (1 - GRAVITY / (4 * SPRING.force));

const { abs, max, sin } = Math;
const steerCurve = createCurve([0, 1, 0], [8, 0.62, -0.04111111], [18, 0.26, -0.018518519], [35, 0.12, 0]);
const assistCurve = createCurve([0, 0, 0], [2, 0, 0], [6, 1, 0]);
const downforceCurve = createCurve([0, 0, 0], [30, 1, 0]);

const createBody = () => ({
  wheels: createWheels(REST),
  train: createDrivetrain(),
  height: REST + WHEEL_RADIUS,
  lift: 0,
  pitch: 0,
  pitchRate: 0,
  roll: 0,
  rollRate: 0,
  steer: 0,
  rest: 0,
});
const createState = (): Omit<DriveState, 'kick'> => ({ slipRear: 0, slipFront: 0, spin: 0, angle: 0, pitch: 0, roll: 0, events: [] });

const readPedals = ({ throttle, brake, reverse, handbrake }: DriveInput): Controls => ({ ...(reverse ? { accel: brake, back: throttle } : { accel: throttle, back: brake }), handbrake: handbrake ? 1 : 0 });

const steer = (body: CarBody, car: DrivenCar, steering: number) => {
  body.steer = lerp(body.steer, steering * steerCurve(abs(car.speed)), STEER_RATE);
  car.steerAngle = body.steer * STEER_LIMIT;
};

const sumForces = (body: CarBody, car: DrivenCar, drive: Traction, controls: Controls, grip: number) => {
  const total = { long: 0, side: 0, up: 0, yaw: 0, pitch: 0, roll: 0 };
  for (const wheel of body.wheels) {
    const { long, side, up, reach } = loadWheel(wheel, car, body, drive, controls, grip);
    total.long += long;
    total.side += side;
    total.up += up;
    total.yaw += side * wheel.z - long * wheel.x;
    total.pitch += up * wheel.z + long * reach;
    total.roll -= up * wheel.x + side * reach;
  }
  return total;
};

const assistSpin = (body: CarBody, car: DrivenCar, { back, handbrake }: Controls, steering: number) => {
  const grounded = body.wheels.filter((wheel) => wheel.grounded).length;
  if (!grounded || !handbrake) return 0;
  return (steering * SPIN_ASSIST.speed * (car.speed < 0 && back > 0 ? -1 : 1) - car.w) * SPIN_ASSIST.force * assistCurve(abs(car.sideSpeed)) * (grounded / 4);
};

const moveBody = (body: CarBody, car: DrivenCar, total: Forces, assist: number, slope: number) => {
  const hill = GRAVITY * 0.55 * sin(slope);
  const before = car.speed;
  const calm = 1 - LINEAR_DAMPING * STEP;
  const still = 1 - ANGULAR_DAMPING * STEP;
  car.speed = (car.speed + (total.long - hill + car.w * car.sideSpeed) * STEP) * calm;
  car.sideSpeed = (car.sideSpeed + (total.side - car.w * before) * STEP) * calm;
  car.w = (car.w + (total.yaw / INERTIA.yaw + assist) * STEP) * still;
  body.lift = (body.lift + (total.up - GRAVITY - DOWNFORCE * downforceCurve(abs(car.speed))) * STEP) * calm;
  body.pitchRate = (body.pitchRate + (total.pitch / INERTIA.pitch) * STEP) * still;
  body.rollRate = (body.rollRate + (total.roll / INERTIA.roll) * STEP) * still;
  body.height += body.lift * STEP;
  body.pitch = clamp(body.pitch + body.pitchRate * STEP, -0.4, 0.4);
  body.roll = clamp(body.roll + body.rollRate * STEP, -0.4, 0.4);
  for (const wheel of body.wheels) {
    wheel.distance = body.height + body.pitch * wheel.z - body.roll * wheel.x - WHEEL_RADIUS;
    wheel.grounded = wheel.distance < TRAVEL;
  }
};

const advance = (body: CarBody, car: DrivenCar, input: DriveInput, events: ShiftEvent[]) => {
  const controls = readPedals(input);
  const [, , right, left] = body.wheels;
  chooseDirection(body.train, car.speed, controls);
  turnEngine(body.train, controls);
  const drive = turnGearbox(body.train, car, controls, (right.current + left.current) / 2, events);
  steer(body, car, input.steering);
  const total = sumForces(body, car, drive, controls, input.grip);
  moveBody(body, car, total, assistSpin(body, car, controls, input.steering), input.slope);
  car.sideAcceleration! += (total.side - car.sideAcceleration!) * approach(STEP, 9);
};

const standStill = (car: DrivenCar, { throttle, slope }: DriveInput) => {
  if (!throttle && abs(car.speed) < 0.12 && abs(car.sideSpeed) < 0.3 && abs(slope) < 0.14) car.speed = car.sideSpeed = car.w = 0;
};

const updateGauges = (body: CarBody, car: DrivenCar, dt: number, input: DriveInput, speedBefore: number) => {
  const idle = IDLE + input.throttle * (body.train.shift > 0 ? 0 : IDLE);
  car.rpm += (clamp(abs(body.train.feedback), idle, REDLINE) - car.rpm) * approach(dt, 10);
  car.forwardAcceleration += ((car.speed - speedBefore) / max(dt, 0.004) - car.forwardAcceleration) * approach(dt, 8);
  car.isBraking = input.brake > 0.08 || input.handbrake ? 1 : 0;
  car.shiftTime = body.train.shift * STEP;
};

const describe = ({ wheels: [right, left, rearRight, rearLeft], pitch, roll }: CarBody, car: DrivenCar) => ({
  slipFront: max(right.slide, left.slide) * 0.85,
  slipRear: max(rearRight.slide, rearLeft.slide) * 0.6,
  spin: max(rearRight.spin, rearLeft.spin),
  angle: car.speed > 3 ? Math.atan2(car.sideSpeed, car.speed) : 0,
  pitch,
  roll: -roll,
});

export const createDrive = () => {
  const state = createState();
  let body = createBody();

  return {
    state,
    step(car: DrivenCar, dt: number, input: DriveInput) {
      if (!(dt > 0)) return;
      const speedBefore = car.speed;
      car.sideAcceleration ??= 0;
      car.throttle += (input.throttle - car.throttle) * approach(dt, input.throttle > car.throttle ? 14 : 20);
      for (body.rest += dt; body.rest >= STEP; body.rest -= STEP) advance(body, car, input, state.events);
      car.a += car.w * dt;
      standStill(car, input);
      updateGauges(body, car, dt, input, speedBefore);
      Object.assign(state, describe(body, car));
    },
    reset() {
      body = createBody();
      Object.assign(state, createState());
    },
  };
};
