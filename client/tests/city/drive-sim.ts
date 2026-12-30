import assert from 'node:assert/strict';
import type { DrivenCar, DriveInput } from '../../src/engine/shared/driving/drive.ts';
import type { VehicleProfile } from '../../src/engine/shared/driving/vehicles.ts';
import { dynamics } from '../../src/engine/shared/driving/drive.ts';

const { hypot, PI } = Math;
export const degrees = 180 / PI;
export const partial = 0.68;

export type Drivetrain = VehicleProfile['drivetrain'];

export function simulation({ drivetrain, frames = [0.01], kph = 0 }: { drivetrain?: Drivetrain; frames?: number[]; kph?: number } = {}) {
  const drive = dynamics.createDrive();
  const ge = kph < 51 ? 1 : kph < 70 ? 2 : kph < 88 ? 3 : 4;
  const v = kph / 3.6;
  const rpm = Math.max(900, v * (100 / 0.66) * [0, 2.6, 1.9, 1.5, 1.22][ge]);
  const car = { a: 0, speed: v, sideSpeed: 0, w: 0, steerAngle: 0, forwardAcceleration: 0, throttle: 0, gear: ge, rpm } as DrivenCar;
  let x = 0, y = 0;
  if (drivetrain) car.vehicleProfile = { id: 'test', drivetrain } as VehicleProfile;
  const run = (seconds: number, throttle = 0, steering = 0, extra: Partial<DriveInput> = {}) => {
    const rows = [];
    const input = { throttle, steering, brake: 0, reverse: false, handbrake: false, grip: 1, slope: 0, ...extra };
    for (let t = 0, i = 0; t < seconds - 1e-9; i++) {
      // Split a frame at input changes so each schedule sees identical controls.
      const dt = Math.min(frames[i % frames.length], seconds - t);
      drive.step(car, dt, input);
      t += dt;
      const { speed: v, sideSpeed: vl, w, a, steerAngle: st, rpm, throttle: thr } = car;
      const { angle, kick, slipRear, slipFront, spin } = drive.state;
      x += (Math.sin(a) * v + Math.cos(a) * vl) * dt;
      y += (Math.cos(a) * v - Math.sin(a) * vl) * dt;
      assert.ok([v, vl, w, a, st, rpm, angle, kick, slipRear, slipFront].every(Number.isFinite));
      // Track follows the velocity vector in world coordinates, independent of body yaw.
      const track = (a + Math.atan2(vl, v)) * degrees;
      rows.push({ t, x, y, track, speed: hypot(v, vl), w, yaw: a * degrees, st, thr, angle: angle * degrees, kick, slipRear, slipFront, spin });
    }
    return rows;
  };
  // Match entry speed (and hence gear) even when launch acceleration changes.
  const accelerateTo = (kmh: number) => {
    for (let i = 0; i < 2000 && car.speed * 3.6 < kmh; i++) run(0.01, 1);
    assert.ok(car.speed * 3.6 >= kmh && car.speed * 3.6 < kmh + 0.2);
    x = y = 0;
  };
  return { run, car, drive, accelerateTo };
}
