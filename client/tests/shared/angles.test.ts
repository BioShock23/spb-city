import assert from 'node:assert/strict';
import { test } from 'node:test';

import { wrapAngle } from '../../src/shared/angles.ts';

for (const [turns, value] of [[0, 0.5], [1, 0.5], [-1, 0.5], [3, -2]])
  test(`WrapAngle_${value}With${turns}FullTurns_Returns${value}`, () => {
    // Act
    const wrapped = wrapAngle(value + turns * Math.PI * 2);

    // Assert
    assert.ok(Math.abs(wrapped - value) < 1e-9, `${wrapped}`);
  });
