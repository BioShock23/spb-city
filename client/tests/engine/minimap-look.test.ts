import assert from 'node:assert/strict';
import { test } from 'node:test';

import { backSize, battleReach, minimapSize, northPlace } from '../../src/engine/page/ui/minimap-look.ts';

test('BattleReach_FootCarAndAir_GrowsWithSpeed', () => {
  // Act
  const [walk, car, air] = [battleReach('walk', 2), battleReach('car', 2), battleReach('walk', 150)];

  // Assert
  assert.ok(walk < car && car < air);
});

test('NorthPlace_LooksNorthAndEast_IsUpAndLeft', () => {
  // Act
  const places = [northPlace(0, 100), northPlace(Math.PI / 2, 100)].map((place) => place.map((value) => Math.round(value) + 0));

  // Assert
  assert.deepEqual(places, [[0, -100], [-100, 0]]);
});

test('BackSize_AnyMinimap_HasRoomForSteps', () => {
  // Act
  const sizes = [112, 124, 200].map(minimapSize);

  // Assert
  assert.ok(sizes.every((size) => backSize(size) > size * 1.4));
});
