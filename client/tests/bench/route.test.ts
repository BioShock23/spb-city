import assert from 'node:assert/strict';
import { test } from 'node:test';

import { ROUTE_SECONDS, shotAt } from '../../src/bench/route.ts';

test('ShotAt_EveryStepOfRoute_MovesWithoutJumps', () => {
  // Arrange
  const times = Array.from({ length: ROUTE_SECONDS * 60 }, (_, i) => i / 60);

  // Act
  const shots = times.map(shotAt);

  // Assert
  const jumps = shots.slice(1).filter((shot, i) => Math.hypot(shot.x - shots[i].x, shot.y - shots[i].y, shot.height - shots[i].height) > 1 || Math.abs(shot.yaw - shots[i].yaw) > 0.05);
  assert.deepEqual(jumps, []);
});

test('ShotAt_WholeRoute_ShowsStreetThenSky', () => {
  // Arrange
  const times = [0, ROUTE_SECONDS / 2, ROUTE_SECONDS];

  // Act
  const legs = times.map((time) => shotAt(time).leg);

  // Assert
  assert.deepEqual(legs, ['street', 'street', 'sky']);
});
