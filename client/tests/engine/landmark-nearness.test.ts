import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { LandmarkEntry } from '../../src/engine/page/render/landmark-streaming/create-landmark-streamer.ts';
import type { Player } from '../../src/engine/page/player/placement.ts';
import { boundingCircle, createNearness } from '../../src/engine/page/render/landmark-streaming/create-landmark-streamer/nearness.ts';

test('BoundingCircle_TwoBoxes_CoversBothWithMargin', () => {
  // Arrange
  const batch = [{ b: [10, 30, 0, 5, -50, -20] }, { b: [-10, 5, 0, 5, -10, 10] }] as LandmarkEntry[];

  // Act
  const circle = boundingCircle(batch);

  // Assert
  assert.deepEqual(circle, [10, 20, 286.0555127546399]);
});

test('DistanceTo_JumpAimedAtEntry_MeasuresFromAimPoint', () => {
  // Arrange
  const nearness = createNearness({ player: { x: 0, y: 0, yaw: 0, eyeHeight: 2 } as Player });
  nearness.aim.point = [990, 500, 170];

  // Act
  const distance = nearness.distanceTo({ b: [1000, 1040, 0, 30, -520, -480] } as LandmarkEntry);

  // Assert
  assert.equal(distance, 10);
});
