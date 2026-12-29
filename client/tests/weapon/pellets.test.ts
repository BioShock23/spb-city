// @ts-nocheck
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { struckMen, survivorsOf } from '../../src/weapon/pellets.ts';

const man = { name: 'прохожий' };
const hitsAt = (...distances: number[]) => distances.map((distance) => ({ distance, target: { man } }));

for (const [name, distances, alive] of [['OneClosePellet', [8], false], ['TwoHalfPellets', [15, 15], false], ['OneHalfPellet', [15], true], ['ManyFarPellets', [22, 30, 40], true]])
  test(`SurvivorsOf_${name}_AliveIs${alive}`, () => {
    // Arrange
    // Act
    const survivors = survivorsOf(hitsAt(...distances), [8, 22, 0]);

    // Assert
    assert.equal(survivors.has(man), alive);
  });

test('StruckMen_LyingAndMissed_AreSkipped', () => {
  // Arrange
  const lying = { distance: 5, target: { man: {}, body: {} } };

  // Act
  const struck = struckMen([lying, { distance: 5 }, ...hitsAt(5, 6)]);

  // Assert
  assert.deepEqual([...struck], [man]);
});
