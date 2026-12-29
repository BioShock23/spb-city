import assert from 'node:assert/strict';
import { test } from 'node:test';

import { loudnessAt } from '../../src/weapon/far-shot.js';

test('LoudnessAt_FarShots_FadeAwayBehindHalfKilometer', () => {
  // Arrange
  const distances = [200, 350, 525, 700, 1200];

  // Act
  const loudness = distances.map(loudnessAt);

  // Assert
  assert.deepEqual(loudness.slice(0, 2), [0.08, 0.08]);
  assert.ok(loudness[2] < 0.05 && loudness[3] < 0.001 && loudness[4] < 0.001);
});
