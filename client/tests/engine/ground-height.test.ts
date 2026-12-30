import assert from 'node:assert/strict';
import { test } from 'node:test';

import { openTown } from '../support/real-town.ts';

const town = await openTown();
const { city } = town;

interface Outline {
  outline: ArrayLike<number>;
}

/** Правило чётности без всяких клеток: сколько раз луч вправо пересёк берега. */
const isInside = (areas: Outline[], x: number, y: number) => {
  let inside = false;
  for (const { outline } of areas)
    for (let i = 0, j = outline.length - 2; i < outline.length; j = i, i += 2)
      if (outline[i + 1] > y !== outline[j + 1] > y && x < ((outline[j] - outline[i]) * (y - outline[i + 1])) / (outline[j + 1] - outline[i + 1]) + outline[i]) inside = !inside;
  return inside;
};

test('IsWaterAt_PointsAcrossCity_AnswersAsOutlinesDo', () => {
  // Arrange
  const points = Array.from({ length: 20_000 }, (_, i) => [((i * 0.754877666) % 1 - 0.5) * 12_000, ((i * 0.569840291) % 1 - 0.5) * 12_000]);
  const expected = points.map(([x, y]) => isInside(city.waterByTile.get(town.tileOf(x, y)) ?? [], x, y));

  // Act
  const answers = points.map(([x, y]) => town.water(x, y));

  // Assert
  assert.ok(expected.includes(true) && expected.includes(false));
  assert.deepEqual(answers, expected);
});

test('GroundHeightAt_MiddleOfEveryBridge_IsNotBelowItsDeck', () => {
  // Arrange
  const bridges = city.roads.filter((road: { isBridge?: unknown; z?: unknown }) => road.isBridge && road.z);
  const middles = bridges.map(({ points, z }: { points: number[]; z: number[] }) => {
    const i = Math.floor((z.length - 1) / 2);
    return { x: (points[i * 2] + points[i * 2 + 2]) / 2, y: (points[i * 2 + 1] + points[i * 2 + 3]) / 2, deck: (z[i] + z[i + 1]) / 2 };
  });

  // Act
  const sunk = middles.filter(({ x, y, deck }: { x: number; y: number; deck: number }) => !(town.ground(x, y, 100) >= deck));

  // Assert
  assert.ok(bridges.length > 100);
  assert.deepEqual(sunk, []);
});
