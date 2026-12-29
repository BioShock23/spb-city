// @ts-nocheck
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { createFixedStep } from '../../src/shared/fixed-step.ts';

test('Advance_UnevenFrames_CarriesRestToNextFrame', () => {
  // Arrange
  const advance = createFixedStep(0.25);
  const ticksPerFrame = [];

  // Act
  for (const dt of [0.125, 0.125, 0.625, 0.125]) {
    let ticks = 0;
    advance(dt, () => ticks++);
    ticksPerFrame.push(ticks);
  }

  // Assert
  assert.deepEqual(ticksPerFrame, [0, 1, 2, 1]);
});

test('Advance_LongFrame_TicksWithStepSize', () => {
  // Arrange
  const advance = createFixedStep(0.25);
  const sizes = [];

  // Act
  advance(0.5, (size) => sizes.push(size));

  // Assert
  assert.deepEqual(sizes, [0.25, 0.25]);
});
