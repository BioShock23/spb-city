import assert from 'node:assert/strict';
import { test } from 'node:test';

import { breakGroup } from '../../src/people/group.js';

for (const [name, v0, expected] of [['Walking', 1.4, 1.4], ['Standing', 0, 1]])
  test(`BreakGroup_${name}Leader_CompanionGetsPace${expected}`, () => {
    // Arrange
    const leader = { v0, r: 'road' };
    const companion = { v0: 0, ld: leader };

    // Act
    breakGroup(leader, [leader, companion]);

    // Assert
    assert.equal(companion.v0, expected);
    assert.equal(companion.ld, null);
  });
