import { clamp } from '../shared/math.ts';
import { lerp } from '../shared/smoothing.ts';
import { createCurve } from './curve.ts';
import type { DrivenCar, ShiftEvent } from '../engine/shared/driving/drive.ts';

/** передача: во сколько раз усиливает и при каких оборотах её меняют */
interface Gear {
  ratio: number;
  low: number;
  high: number;
}

export type Drivetrain = ReturnType<typeof createDrivetrain>;

/** педали: газ и тормоз с учётом заднего хода, ручник 0 или 1 */
export interface Controls {
  accel: number;
  back: number;
  handbrake: number;
}

/** что коробка отдаёт колёсам */
export type Traction = ReturnType<typeof turnGearbox>;

export const IDLE = 900;
export const REDLINE = 6800;
const UPSHIFT = 5600;
const DOWNSHIFT = UPSHIFT * 0.68;
const POWER = 2;
const ENGINE_RATE = 0.2;
const TORQUE_PER_WHEEL = 0.125;
const SHIFT_STEPS = 28;
const RATIOS = [2.6, 1.9, 1.5, 1.22, 1];
const GEARS = new Map<number, Gear>([
  [-1, { ratio: -2.8, low: -9000, high: 0 }],
  ...RATIOS.map((ratio, i): [number, Gear] => [i + 1, { ratio, high: UPSHIFT / ratio, low: i ? DOWNSHIFT / RATIOS[i - 1] : -1 }]),
]);

const { abs, max } = Math;
const torqueCurve = createCurve([0, 0.95, 0], [3.6, 1, 0], [5.6, 0.95, -0.0625], [6.8, 0, 0]);

export const createDrivetrain = () => ({ engineRpm: 0, torque: 0, feedback: 0, shift: 0, reversing: false });

export const chooseDirection = (train: Drivetrain, speed: number, { back }: Pick<Controls, 'back'>) => {
  if (back > 0 && speed < 1) train.reversing = true;
  else if (speed >= 0) train.reversing = false;
};

export const turnEngine = (train: Drivetrain, { accel, back }: Pick<Controls, 'accel' | 'back'>) => {
  const input = clamp(train.reversing && accel <= 0 ? back : accel, 0, 1);
  train.engineRpm = lerp(train.engineRpm, input * REDLINE, ENGINE_RATE);
  train.torque = train.feedback > train.engineRpm ? 0 : torqueCurve(train.feedback * 0.001) * lerp(train.torque, input > 0 ? POWER : 0, ENGINE_RATE);
};

const chooseGear = (train: Drivetrain, car: DrivenCar, { accel, back }: Controls, wheelRpm: number, events: ShiftEvent[]) => {
  if (train.shift > 0 || !(abs(car.speed) > 1 || accel > 0 || back > 0)) return;
  const gear = GEARS.get(car.gear)!;
  const [above, below] = [car.gear < 0 ? 1 : car.gear + 1, car.gear === 1 ? -1 : car.gear - 1];
  const [upper, lower] = [GEARS.get(above), GEARS.get(below)];
  const leaveReverse = gear.ratio < 0 && (!train.reversing || (accel > 0 && car.speed > gear.ratio * 10));
  const goUp = upper && (wheelRpm >= gear.high || leaveReverse) && back <= 0 && !(car.speed < 0 && accel === 0);
  const goReverse = gear.ratio > 0 && lower?.ratio! < 0 && (train.reversing || (back > 0 && car.speed < gear.ratio * 10));
  const goDown = lower && (wheelRpm <= gear.low || goReverse) && !(accel > 0 && lower.ratio <= 0) && (lower.ratio > 0 || car.speed < 1);
  if (!goUp && !goDown) return;
  const next = goUp ? above : below;
  if (next > 0 && car.gear > 0) events.push({ kind: goUp ? 'up' : 'down', from: car.gear, to: next, rpm: car.rpm, throttle: car.throttle });
  car.gear = next;
  train.shift = SHIFT_STEPS;
};

export const turnGearbox = (train: Drivetrain, car: DrivenCar, controls: Controls, axleRpm: number, events: ShiftEvent[]) => {
  train.shift = max(0, train.shift - 1);
  const { ratio } = GEARS.get(car.gear)!;
  const output = train.shift === 0 ? { rpm: train.engineRpm / ratio, torque: abs(ratio) * train.torque * TORQUE_PER_WHEEL } : { rpm: 0, torque: 0 };
  chooseGear(train, car, controls, train.feedback / abs(ratio), events);
  train.feedback = axleRpm * ratio;
  return output;
};
