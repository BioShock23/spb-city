import assert from 'node:assert/strict';
import { test } from 'node:test';

import { skyUnderWeather } from '../../src/engine/page/weather/system/weather-sky.js';

const createPreset = () => ({ n: 'День', wet: 0, el: 45, night: 0, hor: [0.1, 0.2, 0.3], hr2: [0.4, 0.5, 0.6] });

test('SkyUnderWeather_WhenClearAndDry_KeepsPreset', () => {
  // Arrange
  const preset = createPreset();

  // Act
  const sky = skyUnderWeather(preset, 'clear', false);

  // Assert
  assert.deepEqual(sky, createPreset());
});

test('SkyUnderWeather_WhenDryingAfterRain_KeepsGroundWetAndLowersSun', () => {
  // Arrange
  const preset = createPreset();

  // Act
  const sky = skyUnderWeather(preset, 'clear', true);

  // Assert
  assert.equal(sky.wet, 0.75);
  assert.equal(sky.el, 31);
});
