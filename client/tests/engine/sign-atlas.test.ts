import assert from 'node:assert/strict';
import { test } from 'node:test';

import { ATLAS_SIZE, ROW_HEIGHT, claimAtlasSlot } from '../../src/engine/worker/props/shop-signs/sign-atlas.ts';

test('ClaimAtlasSlot_RowIsFull_StartsNextRow', () => {
  // Arrange
  const atlas = { x: ATLAS_SIZE - 100, row: 2 };

  // Act
  const slot = claimAtlasSlot(atlas, 101, 103);

  // Assert
  assert.deepEqual(slot, { left: 0, top: 3 * ROW_HEIGHT, width: 101 });
  assert.deepEqual(atlas, { x: 103, row: 3 });
});

test('ClaimAtlasSlot_AtlasIsFull_ReturnsNull', () => {
  // Arrange
  const lastRow = Math.floor(ATLAS_SIZE / ROW_HEIGHT) - 1;
  const atlas = { x: ATLAS_SIZE, row: lastRow };

  // Act
  const slot = claimAtlasSlot(atlas, 10, 12);

  // Assert
  assert.equal(slot, null);
});
