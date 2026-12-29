import assert from 'node:assert/strict';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

import { build } from 'esbuild';

import { createAudio, renderMotor } from '../support/car-audio.ts';
import { createWorld } from '../support/world.ts';

const entry = fileURLToPath(new URL('../../src/car/sound.ts', import.meta.url));

test('Prepare_BundledAndMinified_MotorStillSounds', async () => {
  // Arrange
  createWorld();
  const { outputFiles: [{ text }] } = await build({ entryPoints: [entry], bundle: true, minify: true, write: false, format: 'iife', globalName: 'bundle' });
  const { createCarSound } = new Function(`${text};return bundle`)();
  const audio = createAudio();
  const sound = createCarSound(audio.context, audio.destination);
  await sound.ready;

  // Act
  sound.start();

  // Assert
  const { exhaust } = renderMotor(audio.motor().processor, { rpm: 1213, load: 1, blocks: 20 });
  assert.ok(Math.max(...exhaust) > 0.01);
});
