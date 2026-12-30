import assert from 'node:assert/strict';
import { test } from 'node:test';

import { obstaclesAround } from '../../../src/police/chase/obstacles.ts';

type Street = Parameters<typeof obstaclesAround>[0];

type Body = Parameters<typeof obstaclesAround>[1];

const body = { on: 1, x: 0, y: 0 } as Body;
const street = (parts: object) => ({ cars: [], still: [], trams: [], ...parts }) as unknown as Street;

test('ObstaclesAround_TramCar_IsThreeWidePlacesAlongIt', () => {
  // Arrange
  const game = street({ trams: [{ sections: [[10, 20, 0]] }] });

  // Act
  const list = obstaclesAround(game, body);

  // Assert
  assert.deepEqual(list, [15, 20, 25].map((y) => ({ x: 10, y, size: 1.4 })));
});

test('ObstaclesAround_OwnCarAmongParked_IsSkipped', () => {
  // Arrange
  const game = street({ still: [body, { on: 1, x: 5, y: 5 }, { on: 0, x: 6, y: 6 }] });

  // Act
  const list = obstaclesAround(game, body);

  // Assert
  assert.deepEqual(list, [{ x: 5, y: 5, size: 1 }]);
});

test('ObstaclesAround_CarsFartherThanSixtyMeters_AreSkipped', () => {
  // Arrange
  const game = street({ cars: [{ x: 61, y: 0 }, { x: 0, y: -61 }, { x: 59, y: -59, bus: true }] });

  // Act
  const list = obstaclesAround(game, body);

  // Assert
  assert.deepEqual(list, [{ x: 59, y: -59, size: 1.4 }]);
});
