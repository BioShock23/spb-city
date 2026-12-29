import assert from 'node:assert/strict';
import { test } from 'node:test';

import { stepForce } from '../../src/engine/page/audio/steps.ts';
import { carTone } from '../../src/engine/page/audio/traffic-voices.ts';

test('Tone_CarDrivesAway_GetsQuieterAndDuller', () => {
  // Act
  const [near, far] = [4, 60].map((distance) => carTone({ distance, speed: 12 }));

  // Assert
  assert.ok(near.roll > 8 * far.roll && near.air > 2 * far.air);
});

test('Tone_CarPassesBy_IsHigherComingThanLeaving', () => {
  // Act
  const [coming, leaving] = [14, -14].map((approach) => carTone({ distance: 10, speed: 14, approach }));

  // Assert
  assert.ok(coming.rollRate > 1.05 * leaving.rollRate);
});

test('Tone_CarWaitsAtLights_OnlyMotorIsHeard', () => {
  // Act
  const { roll, motor } = carTone({ distance: 5, speed: 0 });

  // Assert
  assert.equal(roll, 0);
  assert.ok(motor > 0.1);
});

test('Force_RunnerAndStroller_RunnerStepsHarder', () => {
  // Act
  const [run, stroll] = [0.28, 0.8].map(stepForce);

  // Assert
  assert.deepEqual([run, stroll], [1, 0.5]);
});
