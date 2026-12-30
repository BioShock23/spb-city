import assert from 'node:assert/strict';
import { test } from 'node:test';

import type { Sky } from '../../src/engine/page/render/time-of-day.ts';
import { skyUnderWeather } from '../../src/engine/page/weather/system/weather-sky.ts';

const createPreset = () => ({
  title: 'День',
  wet: 0,
  elevationDegrees: 45,
  night: 0,
  horizon: [0.1, 0.2, 0.3],
  antiSunHorizon: [0.4, 0.5, 0.6],
});

test('SkyUnderWeather_WhenClearAndDry_KeepsPreset', () => {
  // Arrange
  const preset = createPreset();

  // Act
  const sky = skyUnderWeather(preset as unknown as Sky, 'clear', false);

  // Assert
  assert.deepEqual(sky, createPreset());
});

test('SkyUnderWeather_WhenDryingAfterRain_KeepsGroundWetAndLowersSun', () => {
  // Arrange
  const preset = createPreset();

  // Act
  const sky = skyUnderWeather(preset as unknown as Sky, 'clear', true);

  // Assert
  assert.equal(sky.wet, 0.75);
  assert.equal(sky.elevationDegrees, 31);
});
