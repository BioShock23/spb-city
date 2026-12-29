import assert from 'node:assert/strict';
import { test } from 'node:test';

import { loudnessAt, toneAt } from '../../src/weapon/far-shot.js';

test('LoudnessAt_FarShots_FadeAwayBehindHalfKilometer', () => {
  // Arrange
  const distances = [200, 350, 525, 700, 1200];

  // Act
  const loudness = distances.map(loudnessAt);

  // Assert
  assert.deepEqual(loudness.slice(0, 2), [0.08, 0.08]);
  assert.ok(loudness[2] < 0.05 && loudness[3] < 0.001 && loudness[4] < 0.001);
});

test('ToneAt_FartherShot_SoundsDuller', () => {
  // Arrange
  const distances = [0, 60, 150, 400];

  // Act
  const tones = distances.map(toneAt);

  // Assert
  assert.equal(tones[0], 20000);
  assert.ok(tones[1] < 4000 && tones[2] < 1600 && tones[3] < 700);
});
