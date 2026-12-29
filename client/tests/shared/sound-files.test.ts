// @ts-nocheck
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { createSoundFiles } from '../../src/shared/sound-files.ts';
import { createAudio } from '../support/car-audio.ts';

test('Clip_FileMissing_NamesFileAndStatus', async () => {
  // Arrange
  const files = createSoundFiles(createAudio({ missing: ['car-start.m4a'] }).context, 'sounds/');

  // Act
  const loading = files.clip('car-start');

  // Assert
  await assert.rejects(loading, { message: 'Звук car-start.m4a: 404' });
});
