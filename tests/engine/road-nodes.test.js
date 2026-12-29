import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createRoadNodes } from '../../src/engine/worker/geometry/roads/road-nodes.js';
import { workerCityState } from '../../src/engine/worker/tiles/worker-city.js';

test('CreateRoadNodes_PlainRoad_KeepsPointsAndAveragesNormals', () => {
  // Arrange
  const road = { p: [0, 0, 3, 0, 3, 4], c: 3, w: 8 };

  // Act
  const { nodes, roadLength } = createRoadNodes(road);

  // Assert
  assert.equal(roadLength, 7);
  assert.deepEqual(
    nodes.map(({ x, y, s, nx, ny }) => [x, y, s, nx + 0, ny]),
    [
      [0, 0, 0, 0, 1],
      [3, 0, 3, -0.8, 0.6],
      [3, 4, 7, -1, 0],
    ],
  );
});

test('CreateRoadNodes_ShortBridgeOverWater_SplitsSpansAndHeights', () => {
  // Arrange
  workerCityState.workerCity = { names: [] };
  const road = { p: [0, 0, 3, 0, 3, 4], z: [0, 1, 3], br: 1, wat: 1, c: 3, w: 8 };

  // Act
  const { nodeCount, nodes } = createRoadNodes(road);

  // Assert
  assert.equal(nodeCount, 5);
  assert.deepEqual(
    nodes.map(({ s, z }) => [s, z]),
    [
      [0, 0],
      [1.5, 0.5],
      [3, 1],
      [5, 2],
      [7, 3],
    ],
  );
});
