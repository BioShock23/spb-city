import assert from 'node:assert/strict';
import { test } from 'node:test';

import { createPilot } from '../../src/net/pilot.js';

const DT = 0.02;
const flying = (changes = {}) => ({ mode: 'glide', player: { x: 0, y: 0, eyeHeight: 101.72, yaw: 0, pitch: 0 }, glider: { canopy: 1, bank: 0.2 }, ...changes });

test('Pilot_SteadyFlight_IsShownOneFrameAhead', () => {
  // Arrange
  const game = flying();
  const pilot = createPilot(game, () => 7);
  pilot(DT);
  Object.assign(game.player, { y: 0.4, eyeHeight: 101.52 });

  // Act
  const { id, y, height, vy, bank } = pilot(DT);

  // Assert
  assert.deepEqual([id, y, height, vy, bank].map((value) => Number(value.toFixed(6))), [7, 0.8, 99.6, 20, 0.2]);
});

test('Pilot_MovedFarAtOnce_HasNoSpeed', () => {
  // Arrange
  const game = flying();
  const pilot = createPilot(game, () => 7);
  pilot(DT);
  game.player.x = 300;

  // Act
  const { x, vx } = pilot(DT);

  // Assert
  assert.deepEqual([x, vx], [300, 0]);
});
