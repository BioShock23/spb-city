import assert from 'node:assert/strict';
import { test } from 'node:test';

import { canAim, lean, shakySpeed, steadiness, UPRIGHT } from '../../src/weapon/lean.ts';

const HELD = { at: [0.1, -0.1, -0.3], turn: [0, 0.05, 0] };

test('Lean_Upright_ChangesNothing', () => {
  // Arrange
  // Act
  const answers = [lean(HELD, UPRIGHT), steadiness(UPRIGHT), shakySpeed(7, UPRIGHT)];

  // Assert
  assert.deepEqual(answers, [HELD, 1, 7]);
});

test('Lean_Sliding_TiltsWeaponAndSteadiesHands', () => {
  // Arrange
  const sliding = { crouched: 1, sliding: 1 };

  // Act
  const { turn } = lean(HELD, sliding);

  // Assert
  assert.ok(turn[2] > 0.3);
  assert.ok(steadiness(sliding) < 1 && shakySpeed(12, sliding) < 5);
});

test('Lean_Crouched_TiltsWeaponAlmostLikeSliding', () => {
  // Arrange
  const rollOf = (legs: Parameters<typeof lean>[1]) => lean(HELD, legs).turn[2];

  // Act
  const [crouched, sliding] = [rollOf({ crouched: 1, sliding: 0 }), rollOf({ crouched: 1, sliding: 1 })];

  // Assert
  assert.ok(crouched > 0.25 && crouched <= sliding, `${crouched}`);
});

test('Ride_OnScooter_ForbidsAimAndShakesLessThanRun', () => {
  // Arrange
  const riding = { ...UPRIGHT, stance: 'ride' as const };

  // Act
  const answers = [canAim(riding), canAim(UPRIGHT)];

  // Assert
  assert.deepEqual(answers, [false, true]);
  assert.ok(shakySpeed(12, riding) < 7 && shakySpeed(12, riding) > 4.2);
});
