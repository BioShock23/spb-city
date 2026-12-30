import assert from 'node:assert/strict';
import { test } from 'node:test';

import { hitChance } from '../../src/police/patrol/marksmanship.ts';
import { directionTo, loudnessAt } from '../../src/weapon/far-shot.ts';

for (const [name, level, distance, speed, expected] of [
  ['StandingPlayerNearby', 1, 10, 0, 0.49],
  ['RunningPlayerNearby', 1, 10, 6, 0.22],
  ['HighestWantedPointBlank', 5, 0, 0, 0.65],
  ['PlayerInFastCar', 1, 25, 30, 0.05],
] as [string, number, number, number, number][])
  test(`HitChance_${name}_Is${expected}`, () => {
    // Act
    const chance = hitChance(level, distance, speed);

    // Assert
    assert.ok(Math.abs(chance - expected) < 1e-9, `${chance}`);
  });

for (const [distance, expected] of [[0, 1], [14, 0.5], [200, 0.08]])
  test(`LoudnessAt_${distance}Metres_Is${expected}`, () => {
    // Act
    const loudness = loudnessAt(distance);

    // Assert
    assert.equal(loudness, expected);
  });

test('DirectionTo_AnyPoint_HasUnitLength', () => {
  // Act
  const direction = directionTo([1, 2, 3], [4, 2, 7]);

  // Assert
  assert.deepEqual(direction, [0.6, 0, 0.8]);
});
