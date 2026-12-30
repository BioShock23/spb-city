import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';

import { createStamina } from '../../src/player/footwork/stamina.ts';
import type { Stamina } from '../../src/player/footwork/stamina.ts';

const STEP = 0.05;
let stamina: Stamina;

const spendTime = (seconds: number, effort = 0) => {
  for (let time = 0; time < seconds; time += STEP) stamina.step(effort, STEP);
};

beforeEach(() => {
  stamina = createStamina();
});

test('Step_RunsForLong_GetsTired', () => {
  // Act
  spendTime(12, 1);
  const before = stamina.tired;
  spendTime(2, 1);

  // Assert
  assert.deepEqual([before, stamina.tired, stamina.left], [false, true, 0]);
});

test('Step_Dash_TiresFasterThanRun', () => {
  // Act
  spendTime(5, 1.2);
  const dash = stamina.left;
  stamina.reset();
  spendTime(5, 1);

  // Assert
  assert.ok(dash < stamina.left);
});

test('Step_TiredRests_RunsAgainOnlyWithSomeStrength', () => {
  // Arrange
  spendTime(14, 1);

  // Act
  spendTime(1.5);
  const early = stamina.tired;
  spendTime(1.5);

  // Assert
  assert.deepEqual([early, stamina.tired], [true, false]);
});

test('Spend_JumpAndSlide_TakeStrengthThatReturns', () => {
  // Act
  stamina.spend('jump');
  stamina.spend('slide');
  const left = stamina.left;
  spendTime(3);

  // Assert
  assert.equal(left.toFixed(2), '0.87');
  assert.equal(stamina.left, 1);
});
