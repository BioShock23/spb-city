import assert from 'node:assert/strict';
import { test } from 'node:test';

import { cameraBehind, clearShare } from '../../src/engine/page/player/ride/camera.ts';
import { createChase } from '../../src/engine/page/player/ride/chase.ts';

const head = { x: 0, y: 0, height: 1.5 };
const behind = { x: 0, y: -10, height: 1.5 };

test('Chase_WallBehindThenOpenSky_ComesCloseAtOnceAndDrawsBackSlowly', () => {
  // Arrange
  let wall = true;
  const chase = createChase((x: number, y: number) => wall && y < -3);
  const step = () => chase.step(0.1, { x: 0, y: 0, height: 50 }, { yaw: 0, pitch: 0, distance: 12, up: 3 }).distance;

  // Act
  const close = step();
  wall = false;
  const [next, far] = [step(), Array.from({ length: 40 }, step).at(-1)!];

  // Assert
  assert.ok(close < 4 && next > close && next < 8 && far > 11.9, `${close} ${next} ${far}`);
});

test('CameraBehind_LookingNorth_StandsSouthAndAbove', () => {
  // Act
  const { x, y, height } = cameraBehind({ x: 5, y: 5, height: 100 }, 0, 0, 30, 4);

  // Assert
  assert.deepEqual([x, y, height], [5, -25, 104]);
});

test('CameraBehind_LookingDown_RisesHigher', () => {
  assert.ok(cameraBehind({ x: 0, y: 0, height: 0 }, 0, -0.5, 10, 2).height > 6);
});

test('ClearShare_NothingBetween_KeepsWholeDistance', () => {
  assert.equal(clearShare(head, behind, () => false), 1);
});

test('ClearShare_WallBehind_StopsBeforeIt', () => {
  // Act
  const share = clearShare(head, behind, (x: number, y: number) => y < -4);

  // Assert
  assert.ok(share * 10 < 4 && share * 10 > 2.5);
});

test('ClearShare_HeadUnderArch_LooksPastIt', () => {
  assert.equal(clearShare(head, behind, (x: number, y: number) => y > -2), 1);
});

test('ClearShare_DeepInsideHouse_ComesCloseToHead', () => {
  assert.ok(clearShare(head, behind, () => true) <= 0.1);
});
