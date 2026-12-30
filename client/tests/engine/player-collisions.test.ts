import assert from 'node:assert/strict';
import { test } from 'node:test';

import type { Road } from '../../src/engine/shared/city/decode/roads-and-water.ts';
import { measureFootprint } from '../../src/engine/page/player/car-drive/prop-footprint.ts';
import { cutWallsAtRoads } from '../../src/engine/page/player/car-drive/wall-gaps.ts';
import { pushOutOfHulls, resolveParapets } from '../../src/engine/page/player/on-foot/barriers.ts';

const rounded = (values: number[] | null) => values!.map((value: number) => Math.round(value * 1e6) / 1e6);
const parapets = [0, 0, 10, 0, 0.4, 1, 0, 1];

test('CutWallsAtRoads_RoadCrossesOneWall_LeavesGapOnlyThere', () => {
  // Arrange
  const crossed = [0, 0, 20, 0, 3, 7];
  const untouched = [0, 30, 20, 30, 3, 7];
  const carRoad = { roadClass: 1, w: 6, points: [10, -10, 10, 10] };
  const footpath = { roadClass: 5, w: 6, p: [4, -10, 4, 10] };

  // Act
  const walls = cutWallsAtRoads([crossed, untouched], [carRoad, footpath] as unknown as Road[]);

  // Assert
  assert.deepEqual(walls.map(rounded), [[0, 0, 6.6, 0, 3, 7], [13.4, 0, 20, 0, 3, 7], untouched]);
});

test('MeasureFootprint_PyramidOnGround_ReturnsSizeAtBumperHeight', () => {
  // Arrange
  const pyramid = [-1, 0, -2, 1, 0, -2, 1, 0, 2, -1, 0, 2, 0, 1, 0];

  // Act
  const footprint = measureFootprint(pyramid, [0, 1, 4, 1, 2, 4]);

  // Assert
  assert.deepEqual(rounded(footprint), [0, 0, 0.65, 1.3]);
});

test('MeasureFootprint_ModelAboveBumper_ReturnsNull', () => {
  // Arrange
  const sign = [0, 2, 0, 1, 2, 0, 0, 2, 1];

  // Act
  const footprint = measureFootprint(sign, [0, 1, 2]);

  // Assert
  assert.equal(footprint, null);
});

for (const [name, y, feetZ, expected] of [
  ['FromStreet_PushesBackToStreet', 0.1, 0, [-1, 5, 0.32]],
  ['FeetOnTop_StandsOnParapet', -0.2, 0.9, [1, 5, -0.2]],
  ['FromWater_PushesBackToWater', -0.3, 0, [-1, 5, -0.72]],
] as [string, number, number, number[]][])
  test(`ResolveParapets_${name}`, () => {
    // Act
    const result = resolveParapets(parapets, 5, y, 0.32, feetZ, [0, 0, 0]);

    // Assert
    assert.deepEqual(rounded(result), expected);
  });

for (const [name, x, y, expected] of [
  ['InsideHull_MovesToNearestSide', 1, 1.5, [0, 1, 2.4]],
  ['BesideHull_StaysInPlace', 9, 0, [0, 9, 0]],
] as [string, number, number, number[]][])
  test(`PushOutOfHulls_${name}`, () => {
    // Arrange
    const ship = [0, 0, Math.PI / 2, 6, 2];

    // Act
    const result = pushOutOfHulls([ship], x, y, 0.4, [0, 0, 0]);

    // Assert
    assert.deepEqual(rounded(result), expected);
  });
