import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { WorkerCity } from '../../src/engine/shared/city/decode.ts';
import type { Road } from '../../src/engine/shared/city/decode/roads-and-water.ts';
import { createRoadNodes } from '../../src/engine/worker/geometry/roads/road-nodes.ts';
import { workerCityState } from '../../src/engine/worker/tiles/worker-city.ts';

test('CreateRoadNodes_PlainRoad_KeepsPointsAndAveragesNormals', () => {
  // Arrange
  const road = { points: [0, 0, 3, 0, 3, 4], c: 3, w: 8 };

  // Act
  const { nodes, roadLength } = createRoadNodes(road as unknown as Road);

  // Assert
  assert.equal(roadLength, 7);
  assert.deepEqual(
    nodes.map(({ x, y, distanceAlong: s, normalX: nx, normalY: ny }) => [x, y, s, nx + 0, ny]),
    [
      [0, 0, 0, 0, 1],
      [3, 0, 3, -0.8, 0.6],
      [3, 4, 7, -1, 0],
    ],
  );
});

test('CreateRoadNodes_ShortBridgeOverWater_SplitsSpansAndHeights', () => {
  // Arrange
  workerCityState.workerCity = { names: [] } as unknown as WorkerCity;
  const road = { points: [0, 0, 3, 0, 3, 4], z: [0, 1, 3], isBridge: 1, isOverWater: 1, roadClass: 3, w: 8 };

  // Act
  const { nodeCount, nodes } = createRoadNodes(road as unknown as Road);

  // Assert
  assert.equal(nodeCount, 5);
  assert.deepEqual(
    nodes.map(({ distanceAlong: s, z }) => [s, z]),
    [
      [0, 0],
      [1.5, 0.5],
      [3, 1],
      [5, 2],
      [7, 3],
    ],
  );
});
