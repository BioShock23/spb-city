import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Road, WaterPolygon } from '../../src/engine/shared/city/decode/roads-and-water.ts';
import { clipBankByBridges, findShortGaps } from '../../src/engine/worker/tiles/build-tile/embankments/bank-edges.ts';
import { workerCityState } from '../../src/engine/worker/tiles/worker-city.ts';

const square = [0, 0, 100, 0, 100, 60, 0, 60];
const stoneBank = [1, 1, 1, 1];

test('FindShortGaps_ShortBankBetweenOpenEdges_ReturnsItsEdge', () => {
  // Arrange
  const pond = { outline: [100, 100, 120, 100, 124, 100, 140, 100, 140, 120, 100, 120], bankKinds: [0, 1, 0, 1, 1, 1] };

  // Act
  const gaps = findShortGaps(pond as unknown as WaterPolygon, 0, 0);

  // Assert
  assert.deepEqual([...gaps], [1]);
});

test('ClipBankByBridges_BridgeAcrossEdge_LeavesGapForRoad', () => {
  // Arrange
  workerCityState.roadsByTileWorkerCity = new Map([[7, [{ roadClass: 3, w: 8, points: [50, -10, 50, 10] } as unknown as Road]]]);

  // Act
  const pieces = clipBankByBridges(square, stoneBank, 0, 100, 7);

  // Assert
  assert.deepEqual(pieces, [
    [0, 45.499999999775],
    [54.500000000225, 100],
  ]);
});

test('ClipBankByBridges_NoBridgeAcrossEdge_KeepsWholeEdge', () => {
  // Arrange
  workerCityState.roadsByTileWorkerCity = new Map([[7, [{ roadClass: 3, w: 8, points: [50, -10, 50, 10] } as unknown as Road]]]);

  // Act
  const pieces = clipBankByBridges(square, stoneBank, 1, 60, 7);

  // Assert
  assert.deepEqual(pieces, [[0, 60]]);
});
