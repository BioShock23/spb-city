import assert from 'node:assert/strict';
import { test } from 'node:test';

import { createSoundFiles } from '../../src/shared/sound-files.js';
import { createAudio } from '../support/car-audio.js';

test('Clip_FileMissing_NamesFileAndStatus', async () => {
  // Arrange
  const files = createSoundFiles(createAudio({ missing: ['car-start.m4a'] }).context, 'sounds/');

  // Act
  const loading = files.clip('car-start');

  // Assert
  await assert.rejects(loading, { message: 'Звук car-start.m4a: 404' });
});
