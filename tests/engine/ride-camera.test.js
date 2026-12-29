import assert from 'node:assert/strict';
import { test } from 'node:test';

import { cameraBehind, clearShare } from '../../src/engine/page/player/ride/camera.js';

const head = { x: 0, y: 0, height: 1.5 };
const behind = { x: 0, y: -10, height: 1.5 };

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
  const share = clearShare(head, behind, (x, y) => y < -4);

  // Assert
  assert.ok(share * 10 < 4 && share * 10 > 2.5);
});

test('ClearShare_HeadUnderArch_LooksPastIt', () => {
  assert.equal(clearShare(head, behind, (x, y) => y > -2), 1);
});

test('ClearShare_DeepInsideHouse_ComesCloseToHead', () => {
  assert.ok(clearShare(head, behind, () => true) <= 0.1);
});
