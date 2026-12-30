import assert from 'node:assert/strict';
import { test } from 'node:test';

import { createPilot } from '../../src/net/pilot.ts';
import type { Game } from '../../src/engine/page/boot/startup/game-object.ts';

const DT = 0.02;
const flying = (changes = {}) => ({ mode: 'glide', player: { x: 0, y: 0, eyeHeight: 101.72, yaw: 0, pitch: 0 }, glider: { canopy: 1, bank: 0.2 }, ...changes }) as unknown as Game;

test('Pilot_SteadyFlight_TellsExactPlaceAndSpeed', () => {
  // Arrange
  const game = flying();
  const pilot = createPilot(game, () => 7);
  pilot.step(DT);
  Object.assign(game.player, { y: 0.4, eyeHeight: 101.52 });

  // Act
  const { id, y, height, vy, bank } = pilot.step(DT);

  // Assert
  assert.deepEqual([id, y, height, vy, bank].map((value) => Number(value!.toFixed(6))), [7, 0.4, 99.8, 20, 0.2]);
});

test('Pilot_MovedFarAtOnce_HasNoSpeed', () => {
  // Arrange
  const game = flying();
  const pilot = createPilot(game, () => 7);
  pilot.step(DT);
  game.player.x = 300;

  // Act
  const { x, vx } = pilot.step(DT);

  // Assert
  assert.deepEqual([x, vx], [300, 0]);
});

test('PlaceNow_MovedAfterStep_IsWhereCameraLooks', () => {
  // Arrange
  const game = flying();
  const pilot = createPilot(game, () => 7);
  pilot.step(DT);

  // Act
  Object.assign(game.player, { y: 0.5, eyeHeight: 100.72 });

  // Assert
  assert.deepEqual(pilot.placeNow(), { x: 0, y: 0.5, height: 99 });
});
