import assert from 'node:assert/strict';
import { test } from 'node:test';

import { playerMotion } from '../../../src/police/chase/player-motion.ts';
import type { CarState } from '../../../src/engine/page/player/car-drive/state.ts';

type Player = Parameters<typeof playerMotion>[0]['player'];

const pl = { x: 1, y: 2 } as Player;

test('PlayerMotion_CarDriftsFacingEast_AddsForwardAndSidewaysSpeed', () => {
  // Arrange
  const drv = { x: 10, y: 20, a: Math.PI / 2, speed: 15, sideSpeed: 4 } as CarState;

  // Act
  const motion = playerMotion({ mode: 'car', carState: drv, player: pl });

  // Assert
  assert.ok(Math.abs(motion.vx - 15) < 1e-9 && Math.abs(motion.vy + 4) < 1e-9, `${[motion.vx, motion.vy]}`);
  assert.deepEqual([motion.x, motion.y, motion.yaw, motion.driving], [10, 20, Math.PI / 2, true]);
});

test('PlayerMotion_CarDriftsFacingNorth_SlidesToRight', () => {
  // Arrange
  const drv = { x: 0, y: 0, a: 0, speed: 15, sideSpeed: 4 } as CarState;

  // Act
  const { vx, vy } = playerMotion({ mode: 'car', carState: drv, player: pl });

  // Assert
  assert.deepEqual([vx, vy], [4, 15]);
});

test('PlayerMotion_PlayerWalks_StandsAtHisPlace', () => {
  // Arrange
  const drv = { x: 10, y: 20, a: 0, v: 15, vl: 4 } as unknown as CarState;

  // Act
  const motion = playerMotion({ mode: 'walk', carState: drv, player: pl });

  // Assert
  assert.deepEqual(motion, { x: 1, y: 2, vx: 0, vy: 0, driving: false });
});
