import assert from 'node:assert/strict';
import { test } from 'node:test';

import { breakGroup } from '../../src/people/group.ts';
import type { Walker } from '../../src/engine/page/people/walkers/kit.ts';

for (const [name, v0, expected] of [['Walking', 1.4, 1.4], ['Standing', 0, 1]])
  test(`BreakGroup_${name}Leader_CompanionGetsPace${expected}`, () => {
    // Arrange
    const leader = { walkSpeed: v0, r: 'road' } as unknown as Walker;
    const companion = { walkSpeed: 0, leader } as Walker;

    // Act
    breakGroup(leader as Walker, [leader, companion] as Walker[]);

    // Assert
    assert.equal(companion.walkSpeed, expected);
    assert.equal(companion.leader, null);
  });
