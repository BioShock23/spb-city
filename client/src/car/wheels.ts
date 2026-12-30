import { clamp } from '../shared/math.ts';
import { lerp } from '../shared/smoothing.ts';
import { createCurve } from './curve.ts';
import type { DrivenCar } from '../engine/shared/driving/drive.ts';
import type { CarBody } from './drive.ts';
import type { Controls, Traction } from './drivetrain.ts';

export type Wheel = ReturnType<typeof createWheel>;

export const WHEEL_RADIUS = 0.33;
export const TRAVEL = 0.35;
export const SPRING = { force: 5.6, damping: 0.24, bump: 25 };
const RPM_PER_SPEED = (100 * Math.PI) / (2 * Math.PI * WHEEL_RADIUS);
const FORWARD_GRIP = 5.2;
const FORWARD_STRETCH = 10;
const SPRING_SHARE = 0.5;
const FRICTION_SMOOTHNESS = 0.5;
const ACKERMANN = 0.1;
const FRONT = { z: 1.24, grip: 3.2, brake: 0.55, handbrake: 0, axle: 0, driven: false };
const REAR = { z: -1.36, grip: 3.9, brake: 0.35, handbrake: 1, axle: 0.12, driven: true };

const { abs, cos, max, min, sign, sin } = Math;
const forwardFriction = createCurve([0, 0, 0], [0.2, 1, 0], [0.5, 0.95, -0.14], [1.2, 0.86, -0.06], [3, 0.8, 0]);
const sidewaysFriction = createCurve([0, 0, 0], [0.22, 1, 0], [0.5, 0.9, -0.18367347], [1.2, 0.82, 0]);

const createWheel = (axle: typeof FRONT, x: number, distance: number) => ({ ...axle, x, distance, extension: distance / TRAVEL, grounded: true, raw: 0, current: 0, long: 0, side: 0, slide: 0, spin: 0 });

export const createWheels = (distance: number) => ([[FRONT, 0.74], [FRONT, -0.74], [REAR, 0.74], [REAR, -0.74]] as [typeof FRONT, number][]).map(([axle, x]) => createWheel(axle, x, distance));

const turnWheel = (wheel: Wheel, along: number, forward: number, drive: Traction, { accel, back, handbrake }: Controls) => {
  const torque = wheel.driven ? drive.torque : 0;
  const target = wheel.driven ? drive.rpm : 0;
  const hand = wheel.handbrake * handbrake;
  if (wheel.grounded) wheel.raw = along * RPM_PER_SPEED;
  else wheel.raw = lerp(wheel.raw, target, clamp(torque + wheel.brake * back + hand, 0, 1));
  const brake = wheel.brake * (forward > 0 ? back : clamp(accel, 0, 1)) + (torque < 1e-6 ? wheel.axle : 0);
  const driven = lerp(wheel.raw, target, clamp(torque, 0, 1));
  wheel.current = lerp(wheel.raw, lerp(driven, 0, clamp(max(brake, hand), 0, 1)), clamp(torque + brake + hand, 0, 1));
};

const rub = (wheel: Wheel, across: number, bodyAcross: number, grip: number, handbrake: number) => {
  if (!wheel.grounded) {
    wheel.slide = wheel.spin = 0;
    return [0, 0];
  }
  const forwardSlip = (0.01 * (wheel.raw - wheel.current)) / FORWARD_STRETCH;
  const sidewaysSlip = across * 0.1;
  const dependence = wheel.driven ? (handbrake ? 1.45 : 1.85) : 2;
  const long = forwardFriction(abs(forwardSlip)) * -sign(forwardSlip) * FORWARD_GRIP;
  const side = sidewaysFriction(abs(sidewaysSlip)) * -sign(sidewaysSlip) * wheel.grip * clamp(dependence - clamp(abs(forwardSlip), 0, 1), 0, 1);
  const press = (1 - SPRING_SHARE + (1 - wheel.extension) * SPRING_SHARE * clamp(abs(bodyAcross) * 10, 0, 1)) * grip;
  wheel.spin = clamp((abs(forwardSlip) * FORWARD_STRETCH * 2 - 3) / 3, 0, 1);
  wheel.slide = max(clamp((abs(across) - 2.2) / 3, 0, 1), wheel.spin);
  return [long * press, side * press];
};

const pressSpring = (wheel: Wheel, travel: number) => {
  if (!wheel.grounded) return 0;
  const push = SPRING.force * (1 - wheel.extension - SPRING.damping * clamp(travel, -1, 1));
  const stop = wheel.extension === 0 ? -(clamp(travel, -2, 0) + min(0, wheel.distance)) * SPRING.bump : 0;
  return push + stop;
};

/** Силы одного колеса на кузов: вдоль, вбок и вверх, и плечо до земли. */
export const loadWheel = (wheel: Wheel, car: DrivenCar, body: Pick<CarBody, 'lift' | 'pitchRate' | 'rollRate'>, drive: Traction, controls: Controls, grip: number) => {
  const travel = body.lift + body.pitchRate * wheel.z - body.rollRate * wheel.x;
  wheel.extension = clamp(wheel.distance / TRAVEL, 0, 1);
  const up = pressSpring(wheel, travel);

  const reach = wheel.distance + WHEEL_RADIUS;
  const forward = car.speed - car.w * wheel.x + body.pitchRate * reach;
  const across = car.sideSpeed + car.w * wheel.z - body.rollRate * reach;
  const turn = wheel.driven ? 0 : car.steerAngle * (sign(car.steerAngle) === sign(wheel.x) ? 1 + ACKERMANN : 1 - ACKERMANN);
  const [s, c] = [sin(turn), cos(turn)];
  turnWheel(wheel, forward * c + across * s, car.speed, drive, controls);
  const [push, hold] = rub(wheel, across * c - forward * s, across, grip, controls.handbrake);
  wheel.long = lerp(wheel.long, push * c - hold * s, 1 - FRICTION_SMOOTHNESS);
  wheel.side = lerp(wheel.side, push * s + hold * c, 1 - FRICTION_SMOOTHNESS);
  return wheel.grounded ? { long: wheel.long, side: wheel.side, up, reach } : { long: 0, side: 0, up, reach };
};
