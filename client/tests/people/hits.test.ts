import assert from 'node:assert/strict';
import { test } from 'node:test';

import { hitCapsule, hitCylinder } from '../../src/people/hits.ts';

type Ray = [name: string, from: number[], dir: number[], expected: number | null];

const POST = { x: 0, z: 0, bottom: 0, height: 2, radius: 0.5 };
const EAST = [1, 0, 0];

for (const [name, from, dir, expected] of [
  ['Straight', [-3, 1, 0], EAST, 2.5],
  ['FromInside', [0, 1, 0], EAST, 0],
  ['Aside', [-3, 1, 0.6], EAST, null],
  ['Above', [-3, 2.1, 0], EAST, null],
  ['Below', [-3, -0.1, 0], EAST, null],
  ['Away', [3, 1, 0], EAST, null],
  ['StraightDown', [0, 5, 0], [0, -1, 0], null],
] as Ray[])
  test(`HitCylinder_${name}_Returns${expected}`, () => {
    // Act
    const distance = hitCylinder(from, dir, POST);

    // Assert
    assert.equal(distance, expected);
  });

for (const [name, from, dir, expected] of [
  ['Across', [1, 0, -3], [0, 0, 1], 2.5],
  ['AlongAxis', [-3, 0, 0], EAST, 2.5],
  ['PastHead', [2.6, 0, -3], [0, 0, 1], null],
  ['Away', [1, 0, 3], [0, 0, 1], null],
  ['FromInside', [1, 0, -0.1], [0, 0, 1], 0],
] as Ray[])
  test(`HitCapsule_${name}_Returns${expected}`, () => {
    // Act
    const distance = hitCapsule(from, dir, [0, 0, 0], [2, 0, 0], 0.5);

    // Assert
    assert.equal(distance, expected);
  });
