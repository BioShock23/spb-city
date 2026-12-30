import assert from 'node:assert/strict';
import { test } from 'node:test';

import { breadthOf, lensFor, rotate, seenAt, toWorld } from '../../src/weapon/projection.ts';
import { markPlace, toClip } from '../../src/shared/clip.ts';
import { tracerQuads } from '../../src/weapon/quads.ts';
import { createGame } from '../support/game.ts';

const SCREEN = { width: 1600, height: 900 };
const near = (actual: number[], expected: readonly number[]) => actual.forEach((value: number, i: number) => assert.ok(Math.abs(value - expected[i]) < 1e-9, `${actual} вместо ${expected}`));

for (const [name, turn, expected] of [['Pitch', [Math.PI / 2, 0, 0], [0, 1, 0]], ['Yaw', [0, Math.PI / 2, 0], [-1, 0, 0]], ['Roll', [0, 0, Math.PI / 2], [0, 0, -1]]] as const)
  test(`Rotate_ForwardBy${name}_TurnsQuarter`, () => {
    // Arrange
    // Act
    const turned = rotate([0, 0, -1], turn as unknown as number[]);

    // Assert
    near(turned, expected);
  });

test('ToWorld_PointAndDirection_OnlyPointMovesWithCamera', () => {
  // Arrange
  const { camera: cam } = createGame();

  // Act
  const [point, direction] = [1, 0].map((w) => toWorld(cam, [0, 0, -1], w));

  // Assert
  near(point, [0, 1.72, -1]);
  near(direction, [0, 0, -1]);
});

test('SeenAt_WeaponPoint_LandsOnSameScreenPlace', () => {
  // Arrange
  const { camera: cam } = createGame();
  const lens = lensFor(SCREEN);
  const [x, y, z] = [0.1, -0.1, -0.4];

  // Act
  const clip = toClip(cam, seenAt(cam, lens, [x, y, z]));

  // Assert
  near([clip[0] / clip[3], clip[1] / clip[3]], [(x * lens[0]) / -z, (y * lens[1]) / -z]);
});

for (const [name, width, height, breadth] of [['Phone', 400, 900, 0], ['Desktop', 1600, 900, 1]] as const)
  test(`BreadthOf_${name}_Is${breadth}`, () => {
    // Arrange
    // Act
    const actual = breadthOf({ width, height });

    // Assert
    assert.equal(actual, breadth);
  });

for (const [name, clip, place] of [
  ['InView', [2, 1, 0, 10], [0.2, 0.1]], ['Aside', [20, 20, 0, 10], [0.8, 0.75]], ['BehindLeft', [-1, 1, 0, -5], [-0.8, -0.2]], ['RightBehind', [0, 0, 0, -5], [0.8, -0.2]],
] as const)
  test(`MarkPlace_${name}_StaysOnScreen`, () => {
    // Arrange
    // Act
    const actual = markPlace(clip as unknown as number[]);

    // Assert
    near(actual, place);
  });

test('TracerQuads_BehindCamera_IsEmpty', () => {
  // Arrange
  const { camera: cam } = createGame();

  // Act
  const quads = tracerQuads({ from: [0, 1, 5], to: [0, 1, 50], age: 0 }, (point) => toClip(cam, point), 1);

  // Assert
  assert.deepEqual(quads, []);
});
