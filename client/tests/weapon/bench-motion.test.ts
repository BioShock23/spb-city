import assert from 'node:assert/strict';
import { test } from 'node:test';

import { createBenchMotion } from '../../src/weapon/bench/motion.ts';
import type { Carried } from '../../src/weapon/lean.ts';

const CARRIED = { at: [0.14, -0.13, -0.4], turn: [0, 0, 0] };
const CENTER = [0, 0];

const play = (motion: ReturnType<typeof createBenchMotion>, seconds: number, open: boolean, { cursor = CENTER, rate = 60 } = {}) =>
  Array.from({ length: Math.round(seconds * rate) }, () => {
    motion.step(1 / rate, open, cursor);
    return motion.place(CARRIED);
  });
const near = (a: Carried, b: Carried, gap: number) => assert.ok([...a.at, ...a.turn].every((value, i) => Math.abs(value - [...b.at, ...b.turn][i]) < gap), JSON.stringify([a, b]));

test('Inspect_Raised_TurnsHalfwayNotSideways', () => {
  // Arrange
  const motion = createBenchMotion();

  // Act
  const { turn: [, yaw] } = play(motion, 1.5, true).at(-1)!;

  // Assert
  assert.ok(yaw > 0.5 && yaw < 0.9, `${yaw}`);
});

test('Inspect_Raised_OvershootsThenSettles', () => {
  // Arrange
  const motion = createBenchMotion();

  // Act
  const rolls = play(motion, 1.5, true).map(({ turn }) => turn[2]);

  // Assert
  assert.ok(Math.max(...rolls) > rolls.at(-1)! * 1.05);
  assert.ok(rolls.findIndex((roll) => roll > rolls.at(-1)! * 0.9) / 60 < 0.25);
});

test('Inspect_Lowered_ReturnsExactlyToHands', () => {
  // Arrange
  const motion = createBenchMotion();
  play(motion, 1, true);

  // Act
  const last = play(motion, 1.2, false).at(-1);

  // Assert
  assert.equal(last, CARRIED);
});

test('Inspect_CursorMovesRight_WeaponFollows', () => {
  // Arrange
  const [still, moved] = [createBenchMotion(), createBenchMotion()];

  // Act
  const [center, right] = [play(still, 1, true).at(-1)!, play(moved, 1, true, { cursor: [1, 0] }).at(-1)!];

  // Assert
  assert.ok(right.turn[1] < center.turn[1] - 0.05);
});

test('Inspect_AnyFrameRate_SameMovement', () => {
  // Arrange
  const rates = [30, 60, 120];

  // Act
  const places = rates.map((rate) => play(createBenchMotion(), 0.2, true, { rate }).at(-1));

  // Assert
  near(places[0]!, places[1]!, 0.01);
  near(places[1]!, places[2]!, 0.01);
});
