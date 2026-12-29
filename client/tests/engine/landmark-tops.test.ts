// @ts-nocheck
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { createLandmarkTops, createTopsCollector } from '../../src/engine/shared/landmarks/tops.ts';

const collect = (...triangles: number[][][]) => {
  const collector = createTopsCollector();
  const p = triangles.flat().flatMap(([x, height, y]) => [x, height, -y, 0]);
  collector.add({ positions: Float32Array.from(p), indices: Uint32Array.from(triangles.flat(), (_, index) => index) });
  const tops = createLandmarkTops();
  tops.add(collector.pack());
  return tops;
};

test('At_WideFlatRoof_IsCoveredInTheMiddle', () => {
  // Arrange
  const tops = collect([[0, 20, 0], [60, 20, 0], [0, 20, 60]], [[60, 20, 0], [60, 20, 60], [0, 20, 60]]);

  // Act
  const heights = [[30, 30], [5, 50], [55, 55], [70, 30]].map(([x, y]) => tops.at(x, y));

  // Assert
  assert.deepEqual(heights, [20, 20, 20, -1]);
});

test('At_SpireAboveRoof_TellsHighest', () => {
  // Arrange
  const tops = collect([[0, 10, 0], [20, 10, 0], [0, 10, 20]], [[1, 10, 1], [2, 70, 2], [3, 10, 1]]);

  // Act, Assert
  assert.equal(tops.at(2, 2), 70);
});

test('At_LowPavement_IsNotAnObstacle', () => {
  assert.equal(collect([[0, 0.4, 0], [20, 0.4, 0], [0, 0.4, 20]]).at(3, 3), -1);
});
