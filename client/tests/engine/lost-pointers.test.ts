import assert from 'node:assert/strict';
import { test } from 'node:test';

import { findLostPointers } from '../../src/engine/page/ui/controls/lost-pointers.ts';

const pointers = new Map([
  [7, [100, 100]],
  [8, [600, 300]],
  [9, [900, 50]],
]);

test('FindLostPointers_WhenOneTouchLeft_ReturnsFarthestFromIt', () => {
  // Arrange
  const touches = [{ clientX: 603, clientY: 304 }];

  // Act
  const lost = findLostPointers(pointers, touches);

  // Assert
  assert.deepEqual(
    lost.map(([pointerId]) => pointerId),
    [7, 9],
  );
  assert.equal(lost[1][1], Math.hypot(297, -254));
});

test('FindLostPointers_WhenNoTouchesLeft_ReturnsAll', () => {
  // Act
  const lost = findLostPointers(pointers, []);

  // Assert
  assert.deepEqual(lost, [
    [7, 1e9],
    [8, 1e9],
    [9, 1e9],
  ]);
});
