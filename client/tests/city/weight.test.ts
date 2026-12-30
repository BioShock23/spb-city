import assert from 'node:assert/strict';
import { test } from 'node:test';

import type { DrivenCar, DriveInput } from '../../src/engine/shared/driving/drive.ts';
import type { VehicleProfile } from '../../src/engine/shared/driving/vehicles.ts';
import { dynamics } from '../../src/engine/shared/driving/drive.ts';
import { vehicles } from '../../src/engine/shared/driving/vehicles.ts';

const FRAME = 1 / 60;
const GRAVITY = 9.81;
const DEGREES = 180 / Math.PI;
const CITY = 14;
const FAST = 28;

/** Машина, разогнанная до speed метров в секунду, и руль с педалями к ней. */
const cruise = (profile: VehicleProfile, speed: number) => {
  const drive = dynamics.createDrive();
  const car = { a: 0, speed: 0, sideSpeed: 0, w: 0, steerAngle: 0, forwardAcceleration: 0, throttle: 0, gear: 1, rpm: 900, vehicleProfile: profile } as DrivenCar;
  const { power = 1, steeringScale = 1 } = profile;
  const run = (seconds: number, { throttle = 0, steering = 0, ...rest }: Partial<DriveInput> = {}, visit: (car: DrivenCar, time: number) => void = () => {}) => {
    for (let i = 0; i < Math.round(seconds / FRAME); i++) {
      drive.step(car, FRAME, { brake: 0, reverse: false, handbrake: false, grip: 1, slope: 0, ...rest, throttle: throttle * power, steering: steering * steeringScale });
      visit(car, i * FRAME);
    }
  };
  while (car.speed < speed) run(FRAME, { throttle: 1 });
  return { car, run };
};
const driftOf = ({ speed, sideSpeed }: DrivenCar) => Math.abs(Math.atan2(sideSpeed, Math.max(0.1, speed))) * DEGREES;

for (const profile of vehicles) {
  test(`Turn_${profile.id}WithHeldKey_PullsLikeRoadCar`, () => {
    // Arrange
    const { car, run } = cruise(profile, CITY);

    // Act
    run(2.5, { throttle: 0.4, steering: 1 });

    // Assert
    const pull = (car.w * car.speed) / GRAVITY;
    assert.ok(pull > 0.6 && pull < 1.15, `${pull}`);
  });

  test(`Turn_${profile.id}KeyReleased_KeepsTurningByInertia`, () => {
    // Arrange
    const { car, run } = cruise(profile, CITY);
    run(2, { throttle: 0.4, steering: 1 });
    const before = car.w;

    // Act
    run(0.25);
    const soon = car.w;
    run(1.5);

    // Assert
    assert.ok(soon > before * 0.3, `${soon / before}`);
    assert.ok(Math.abs(car.w) < before * 0.05);
  });

  test(`Weave_${profile.id}AtSpeed_DoesNotFollowEveryJerk`, () => {
    // Arrange
    const { run } = cruise(profile, FAST);
    let fastest = 0;

    // Act
    for (let i = 0; i < 12; i++) run(0.25, { throttle: 0.5, steering: i % 2 ? -1 : 1 }, ({ w }) => (fastest = Math.max(fastest, Math.abs(w))));

    // Assert
    assert.ok(fastest * DEGREES < 32, `${fastest * DEGREES}`);
  });

  test(`Turn_${profile.id}FullThrottle_KeepsRearBehind`, () => {
    // Arrange
    const { run } = cruise(profile, CITY);
    let widest = 0;

    // Act
    run(4, { throttle: 1, steering: 1 }, (car) => (widest = Math.max(widest, driftOf(car))));

    // Assert
    assert.ok(widest < 12, `${widest}`);
  });

  test(`Handbrake_${profile.id}InTurn_StillSlides`, () => {
    // Arrange
    const { run } = cruise(profile, 18);
    let widest = 0;

    // Act
    run(1, { steering: 1, handbrake: true }, (car) => (widest = Math.max(widest, driftOf(car))));

    // Assert
    assert.ok(widest > 20, `${widest}`);
  });
}
