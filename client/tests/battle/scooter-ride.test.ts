import assert from 'node:assert/strict';
import { test } from 'node:test';

import { createRide } from '../../src/battle/scooters/ride.ts';

const STEP = 1 / 60;

interface Pedals {
  forwardInput?: number;
  sideInput?: number;
  air?: boolean;
  yaw?: number;
}

const start = ([velocityX, velocityY] = [0, 0], yaw = 0) => {
  const ride = createRide(yaw);
  let velocity = [velocityX, velocityY];
  return {
    ride,
    speed: () => Math.hypot(...velocity),
    course: () => Math.atan2(velocity[0], velocity[1]),
    go(seconds: number, { forwardInput = 0, sideInput = 0, air = false, yaw: look = 0 }: Pedals = {}) {
      for (let time = 0; time < seconds; time += STEP) velocity = ride.go({ velocityX: velocity[0], velocityY: velocity[1], forwardInput, sideInput, air }, look, STEP);
      return velocity;
    },
  };
};

test('Go_FullThrottle_IsFasterThanDashInASecond', () => {
  // Arrange
  const scooter = start();

  // Act
  scooter.go(1, { forwardInput: 1 });
  const soon = scooter.speed();
  scooter.go(3, { forwardInput: 1 });

  // Assert
  assert.ok(soon > 8.5, `${soon}`);
  assert.ok(Math.abs(scooter.speed() - 12) < 0.01);
});

test('Go_NoInput_RollsOnAndStops', () => {
  // Arrange
  const scooter = start([0, 12]);

  // Act
  scooter.go(1);
  const rolling = scooter.speed();
  scooter.go(4);

  // Assert
  assert.ok(rolling > 7 && rolling < 10, `${rolling}`);
  assert.equal(scooter.speed(), 0);
});

test('Go_LookTurned_FollowsInArcAndLeansThere', () => {
  // Arrange
  const scooter = start([0, 12]);

  // Act
  scooter.go(0.2, { forwardInput: 1, yaw: 1.5 });
  const [course, lean] = [scooter.course(), scooter.ride.lean];
  scooter.go(1, { forwardInput: 1, yaw: 1.5 });

  // Assert
  assert.ok(course > 0.4 && course < 1 && lean > 0.05, `${course} ${lean}`);
  assert.ok(Math.abs(scooter.course() - 1.5) < 0.01);
});

test('Go_PullBack_BrakesFirstThenCreepsBack', () => {
  // Arrange
  const scooter = start([0, 12]);

  // Act
  scooter.go(0.4, { forwardInput: -1 });
  const braking = [scooter.speed(), scooter.course()];
  scooter.go(2, { forwardInput: -1 });

  // Assert
  assert.ok(braking[0] < 6 && Math.abs(braking[1]) < 0.01, `${braking}`);
  assert.ok(Math.abs(scooter.speed() - 3) < 0.01 && Math.abs(Math.abs(scooter.course()) - Math.PI) < 0.01);
});

test('Go_InAir_KeepsVelocity', () => {
  // Arrange
  const scooter = start([3, 9]);

  // Act
  const velocity = scooter.go(0.5, { forwardInput: -1, air: true });

  // Assert
  assert.deepEqual(velocity, [3, 9]);
});
