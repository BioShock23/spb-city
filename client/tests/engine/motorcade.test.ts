import assert from 'node:assert/strict';
import { test } from 'node:test';

import type { TrafficCar } from '../../src/engine/page/traffic/cars/car-record.ts';
import { keepSpacing } from '../../src/engine/page/traffic/motorcade/convoy-driving.ts';
import { pullOverShift } from '../../src/engine/page/traffic/motorcade/giving-way.ts';

const rounded = (values: number[]) => values.map((value: number) => Number(value.toFixed(3)));

const createCarInLane = (road: object, laneIndex: number, direction = 1) => ({
  halfWidth: 0.95,
  currentPath: { laneIndex, a: { r: { points: [0, 0, 100, 0], roadClass: 1, laneCount: 4, ...road }, direction, laneCount: 3 } },
}) as unknown as TrafficCar;

test('PullOverShift_OneWayRoad_MovesToNearestCurb', () => {
  // Arrange
  const road = { w: 12, isOneWay: 1 };

  // Act
  const [[right], [left]] = [0, 2].map((laneIndex) => pullOverShift(createCarInLane(road, laneIndex)));

  // Assert
  assert.deepEqual(rounded([right, left] as number[]), [0.63, -2.85]);
});

test('PullOverShift_AtCrossing_StaysInLane', () => {
  // Arrange
  const car = { halfWidth: 0.95, currentPath: { isConnector: 1 } } as unknown as TrafficCar;

  // Act
  const shift = pullOverShift(car);

  // Assert
  assert.deepEqual(shift, [0, 1]);
});

test('KeepSpacing_TailFellBehind_SlowsLeadersAndSpeedsTail', () => {
  // Arrange
  const convoy = [0, -14, -60].map((x) => ({ x, y: 0 }) as TrafficCar);

  // Act
  keepSpacing(convoy);

  // Assert
  assert.deepEqual(rounded(convoy.map((car) => car.convoySpeed)), [12.245, 8.25, 20.625]);
});
