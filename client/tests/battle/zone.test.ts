import assert from 'node:assert/strict';
import { test } from 'node:test';

import { nearestInside, nextCircle, wayInside } from '../../src/battle/zone/circle.ts';
import { createMiniPlace, flightEnds } from '../../src/battle/zone/maps.ts';
import type { Circle } from '../../src/net/protocol.ts';

const circle = { x: 100, y: 0, radius: 50 };
const roundOf = (now: Circle, to: Circle) => ({ circle: () => now, data: { zone: { to } } });

test('NearestInside_OutsideAndInside_GoesToTheEdgeOrStays', () => {
  // Act
  const places = [nearestInside({ x: 0, y: 0 }, circle), nearestInside({ x: 90, y: 5 }, circle)];

  // Assert
  assert.deepEqual(places, [{ x: 50, y: 0 }, { x: 90, y: 5 }]);
});

test('WayInside_OutsideAndInside_LeadsToTheEdgeOrNowhere', () => {
  // Act
  const ways = [wayInside({ x: 0, y: 0 }, circle), wayInside({ x: 90, y: 5 }, circle)];

  // Assert
  assert.deepEqual(ways, [{ x: 50, y: 0 }, null]);
});

test('NextCircle_CurrentHasReachedIt_ReturnsNull', () => {
  // Arrange
  const smaller = { ...circle, radius: 20 };

  // Act
  const answers = [nextCircle(roundOf(circle, smaller), 0), nextCircle(roundOf(circle, circle), 0), nextCircle({ circle: () => null, data: null }, 0)];

  // Assert
  assert.deepEqual(answers, [smaller, null, null]);
});

test('MiniPlace_PlayerLooksEast_EastIsUpAndFarPointsAreNotPulled', () => {
  // Arrange
  const place = createMiniPlace({ x: 10, y: 0, yaw: Math.PI / 2 }, 2);

  // Act
  const [x, y] = place({ x: 1010, y: 0 }).map(Math.round);

  // Assert
  assert.deepEqual([x + 0, y], [0, -2000]);
});

test('FlightEnds_ByTimeAndSpeed_GivesStartAndFinish', () => {
  // Act
  const ends = flightEnds({ x: -900, y: 10, vx: 50, vy: -1, since: 1000, until: 11000 });

  // Assert
  assert.deepEqual(ends, [{ x: -900, y: 10 }, { x: -400, y: 0 }]);
});
