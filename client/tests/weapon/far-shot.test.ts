import assert from 'node:assert/strict';
import { test } from 'node:test';

import { createFarShot, loudnessAt, toneAt } from '../../src/weapon/far-shot.ts';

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

test('FarShot_WithSuppressor_NoFlashAndSilentAfterHundredFortyMeters', () => {
  // Arrange
  const [played, flashes]: [[step: string, loudness: number][], number[]] = [[], []];
  const game = { player: { x: 0, y: 0, yaw: 0 }, particles: { emit: () => flashes.push(1) } };
  const weapon = { state: { tracers: [] }, sound: { play: (step: string, name: string, loudness: number) => played.push([step, loudness]) } };
  const show = createFarShot({ game, weapon } as unknown as Parameters<typeof createFarShot>[0]);
  const shoot = (distance: number, quiet: boolean) => show({ name: 'rifle', shooter: { x: 0, y: distance }, distance, from: [0, 1, -distance], ends: [[0, 1, 0]], quiet });

  // Act
  shoot(20, true);
  shoot(150, true);
  const [silent, dark] = [played.length, flashes.length];
  shoot(20, false);

  // Assert
  assert.deepEqual([silent, dark, flashes.length, played.map(([step]) => step)], [1, 0, 2, ['quiet', 'shot']]);
  assert.ok(played[0][1] < played[1][1] / 3);
});
