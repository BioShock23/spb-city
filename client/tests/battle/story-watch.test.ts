import assert from 'node:assert/strict';
import { test } from 'node:test';

import { createWatch } from '../../src/battle/story/watch.ts';
import type { Mark } from '../../src/net/map.ts';

const HERE = { x: 0, y: 0 };

const createStand = () => {
  const marks: (Mark & { height?: number })[] = [
    { id: 2, x: 10, y: 0, mode: 'walk', yaw: 1, height: 5 },
    { id: 3, x: 50, y: 0, mode: 'walk', yaw: 2, height: 6 },
    { id: 4, x: 900, y: 0, mode: 'car' },
  ];
  const out = new Set<number>();
  const watch = createWatch({ peers: { marks: () => marks }, isOut: (id) => out.has(id), ground: () => 3 });
  return { watch, marks, out };
};

test('Begin_KillerAlive_WatchesKiller', () => {
  // Arrange
  const { watch } = createStand();

  // Act
  watch.begin(3, HERE);

  // Assert
  assert.equal(watch.target, 3);
});

test('Begin_NoKiller_WatchesNearest', () => {
  // Arrange
  const { watch } = createStand();

  // Act
  watch.begin(0, HERE);

  // Assert
  assert.equal(watch.target, 2);
});

test('Turn_BothWays_GoesAroundTheAlive', () => {
  // Arrange
  const { watch } = createStand();
  watch.begin(2, HERE);

  // Act
  const seen = [1, 1, 1, -1].map((side) => {
    watch.turn(side);
    return watch.target;
  });

  // Assert
  assert.deepEqual(seen, [3, 4, 2, 4]);
});

test('Step_TargetIsKilled_MovesToItsKillerAfterPause', () => {
  // Arrange
  const { watch, out } = createStand();
  watch.begin(2, HERE);
  out.add(2);
  watch.note({ id: 2, by: 4 });

  // Act
  const seen = [100, 1000, 2000].map((now) => {
    watch.step(now);
    return watch.target;
  });

  // Assert
  assert.deepEqual(seen, [2, 2, 4]);
});

test('Step_TargetDiesWithoutKiller_MovesToNearestToIt', () => {
  // Arrange
  const { watch, out } = createStand();
  watch.begin(3, HERE);
  out.add(3);

  // Act
  for (const now of [100, 2000]) watch.step(now);

  // Assert
  assert.equal(watch.target, 2);
});

test('Place_TargetBecomesFarDot_KeepsHeightAndTurn', () => {
  // Arrange
  const { watch, marks } = createStand();
  watch.begin(3, HERE);
  marks[1] = { id: 3, x: 60, y: 0, mode: 'walk' };

  // Act
  watch.step(100);

  // Assert
  const { x, height, yaw } = watch.place()!;
  assert.deepEqual({ x, height, yaw }, { x: 60, height: 6, yaw: 2 });
});

test('Place_FarTargetNeverSeenNear_StandsOnGround', () => {
  // Arrange
  const { watch } = createStand();
  watch.begin(4, HERE);

  // Act
  const { height, yaw } = watch.place()!;

  // Assert
  assert.deepEqual({ height, yaw }, { height: 3, yaw: 0 });
});

test('Place_AnyTarget_OffersNoJump', () => {
  // Arrange
  const { watch } = createStand();

  // Act
  watch.begin(2, HERE);

  // Assert
  assert.equal(watch.place()!.canJump, false);
});

test('Place_NobodyAlive_StaysWhereWatchingBegan', () => {
  // Arrange
  const { watch, out } = createStand();
  for (const id of [2, 3, 4]) out.add(id);

  // Act
  watch.begin(2, { x: 70, y: 8 });

  // Assert
  const { x, y, height } = watch.place()!;
  assert.deepEqual({ x, y, height }, { x: 70, y: 8, height: 3 });
});
