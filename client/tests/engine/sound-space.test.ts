import assert from 'node:assert/strict';
import { test } from 'node:test';

import { makeImpulse } from '../../src/engine/page/audio/impulse.ts';
import { HEARING, describeSpace } from '../../src/engine/page/audio/space.ts';
import { createSpaceProbe } from '../../src/engine/page/player/surroundings/space-probe.ts';

type IsWall = Parameters<typeof createSpaceProbe>[0];

const RATE = 8000;
const energy = (samples: Float32Array, from: number, to: number) => samples.slice(from * RATE, to * RATE).reduce((sum: number, value: number) => sum + value * value, 0);
const lookAround = (isWall: IsWall) => {
  const probe = createSpaceProbe(isWall);
  return [0, 1, 2, 3].map(() => probe(0, 0)).at(-1)!;
};

for (const [place, isWall, expected] of [
  ['YardOf12Meters', (x: number, y: number) => Math.max(Math.abs(x), Math.abs(y)) > 12, 'yard'],
  ['StreetOf30Meters', (x: number) => Math.abs(x) > 15, 'street'],
  ['Square', () => false, 'open'],
] as [string, IsWall, 'yard' | 'street' | 'open'][])
  test(`Describe_${place}_SoundsLike${expected}`, () => {
    // Arrange
    const distances = lookAround(isWall);

    // Act
    const space = describeSpace(distances);

    // Assert
    assert.ok(space[expected] > 0.7, JSON.stringify(space));
    assert.equal(Number((space.yard + space.street + space.open).toFixed(6)), 1);
  });

test('Describe_YardFromHighAbove_SoundsOpen', () => {
  // Act
  const space = describeSpace(Array(16).fill(8), 60);

  // Assert
  assert.equal(space.open, 1);
});

test('Probe_NoWalls_HearsToTheLimit', () => {
  // Act
  const distances = lookAround(() => false);

  // Assert
  assert.deepEqual([...new Set(distances)], [HEARING]);
});

test('Impulse_WithDelay_StartsLaterAndFades', () => {
  // Arrange
  const shape = { seconds: 1, decay: 0.8, delay: 0.1, bright: 0.6, dark: 0.1 };

  // Act
  const [left] = makeImpulse(shape, RATE);

  // Assert
  assert.equal(energy(left, 0, 0.1), 0);
  assert.ok(energy(left, 0.15, 0.35) > 20 * energy(left, 0.65, 0.85));
});
