// @ts-nocheck
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { createRoll } from '../../src/engine/page/audio/scape/callers.ts';
import { bedLevels } from '../../src/engine/page/audio/scape/mood.ts';
import { HALL, OPEN } from '../../src/engine/page/audio/space.ts';

const YARD = { yard: 1, street: 0, open: 0, hall: 0 };
const STREET = { yard: 0, street: 1, open: 0, hall: 0 };
const loudest = (levels) => Object.entries(levels).sort((a, b) => b[1] - a[1])[0][0];

for (const [name, place, expected] of [
  ['Avenue', { road: 1, space: STREET }, 'avenue'],
  ['Yard', { road: 0.4, space: YARD }, 'yard'],
  ['Embankment', { water: 1, road: 0.3, space: OPEN }, 'quay'],
  ['Garden', { green: 1, space: OPEN }, 'park'],
  ['NightSquare', { road: 0.5, night: true, space: OPEN }, 'night'],
])
  test(`Mix_${name}_IsLedByItsOwnRecording`, () => {
    // Act
    const levels = bedLevels(place);

    // Assert
    assert.equal(loudest(levels), expected, JSON.stringify(levels));
  });

test('Mix_HighInTheSky_OnlyWindIsLeft', () => {
  // Act
  const { wind, ...city } = bedLevels({ water: 1, road: 1, green: 1, height: 400, space: OPEN });

  // Assert
  assert.equal(wind, 1);
  assert.deepEqual([...new Set(Object.values(city))], [0]);
});

test('Mix_MetroInStorm_NothingFromTheStreet', () => {
  // Act
  const levels = bedLevels({ rain: 1, height: Infinity, space: HALL });

  // Assert
  assert.deepEqual([...new Set(Object.values(levels))], [0]);
});

test('Roll_NoPlaceForGulls_NeverCallsThem', () => {
  // Arrange
  const callers = { gull: { every: [1, 2], chance: ({ water }) => water } };
  const roll = createRoll(callers, () => 0.5);
  const cryIn = (place) => Array.from({ length: 100 }, () => roll(0.1, place)).flat().length;

  // Act
  const [inland, ashore] = [cryIn({ water: 0, height: 2 }), cryIn({ water: 1, height: 2 })];

  // Assert
  assert.deepEqual([inland, ashore], [0, 6]);
});
