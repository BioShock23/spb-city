import assert from 'node:assert/strict';
import { test } from 'node:test';

import { createReport } from '../../src/bench/report.ts';
import type { Frame } from '../../src/bench/report.ts';

const machine = { build: 'abc', gpu: 'Тестовая', screen: '1440 на 810', browser: 'Chrome/150', quality: 1, sharpness: 0.75, loading: 6.12 };
const framesOf = (leg: Frame['leg'], time: number, count = 100): Frame[] => Array.from({ length: count }, () => ({ leg, time, work: time / 2 }));

for (const { name, street, sky, verdict } of [
  { name: 'SmoothEverywhere', street: 16, sky: 16, verdict: 'Пойдёт отлично' },
  { name: 'SlowOnStreet', street: 25, sky: 10, verdict: 'Играть можно' },
  { name: 'SlideShowInSky', street: 16, sky: 50, verdict: 'Будет тормозить' },
])
  test(`CreateReport_${name}_JudgesByWorstPart`, () => {
    // Arrange
    const frames = [...framesOf('street', street), ...framesOf('sky', sky)];

    // Act
    const report = createReport(frames, machine);

    // Assert
    assert.equal(report.verdict, verdict);
  });

test('CreateReport_OneLongFrame_CountsHitchAndKeepsUsualFrame', () => {
  // Arrange
  const frames = [...framesOf('street', 20), { leg: 'sky' as const, time: 120, work: 90 }];

  // Act
  const { text } = createReport(frames, machine);

  // Assert
  assert.match(text, /обычно 20,0 мс, 95 из 100 до 20,0, худший 120/);
  assert.match(text, /Рывков дольше 50 мс: 1/);
});

test('CreateReport_NoFrames_StillReports', () => {
  // Act
  const { verdict } = createReport([], machine);

  // Assert
  assert.equal(verdict, 'Будет тормозить');
});
