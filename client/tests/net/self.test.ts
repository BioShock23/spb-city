import assert from 'node:assert/strict';
import { test } from 'node:test';

import { createSelf } from '../../src/net/self.ts';
import type { GameDouble } from '../support/game.ts';

const createGame = () => ({
  mode: 'walk',
  player: { x: 10, y: 20, eyeHeight: 2.72, yaw: 1, pitch: 0.2 },
  carState: { x: 5, y: 6, g: 0.4, a: 0 },
}) as unknown as GameDouble;

test('Report_Walking_TellsFeetHeightAndSpeed', () => {
  const game = createGame();
  const self = createSelf(game);
  const first = self.report(0, 1000);
  assert.deepEqual([first!.at, first!.mode, first!.x, Math.round(first!.height * 1e6) / 1e6, first!.vx], [1000, 'walk', 10, 1, 0]);
  game.player.x += 0.5;
  assert.equal(self.report(100, 1100)!.vx, 5);
});

test('Report_TooEarly_WaitsForItsTurn', () => {
  const self = createSelf(createGame());
  self.report(0, 0);
  assert.equal(self.report(16, 16), null);
});

test('Report_StandingStill_SpeaksRarelyAndStartsAtOnce', () => {
  const game = createGame();
  const self = createSelf(game);
  const reports = Array.from({ length: 40 }, (_, i) => self.report(i * 50, i * 50)).filter(Boolean);
  assert.equal(reports.length, 5);
  assert.equal(self.report(2000, 2000), null);
  game.player.y += 0.2;
  assert.ok(self.report(2050, 2050));
});

test('Report_DrivingThroughPi_SpinsTheShortWay', () => {
  const game = Object.assign(createGame(), { mode: 'car' });
  game.carState.a = 3.1;
  const self = createSelf(game);
  self.report(0, 0);
  game.carState.a = -3.1;
  const { mode, x, height, spin } = self.report(100, 100)!;
  assert.deepEqual([mode, x, height], ['car', 5, 0.4]);
  assert.ok(spin > 0 && spin < 1);
});

test('Report_TeleportOrChangeOfMode_HasNoSpeed', () => {
  const game = createGame();
  const self = createSelf(game);
  self.report(0, 0);
  game.player.x = 5000;
  assert.equal(self.report(50, 50)!.vx, 0);
  game.mode = 'car';
  assert.equal(self.report(100, 100)!.vx, 0);
});

test('Report_OnRoof_IsWalking', () => {
  assert.equal(createSelf(Object.assign(createGame(), { mode: 'roof' })).report(0, 0)!.mode, 'walk');
});

test('Report_InPlaneOrGliding_TellsOwnModeAndHeight', () => {
  for (const mode of ['plane', 'glide']) {
    // Arrange
    const game = createGame();
    Object.assign(game, { mode });
    game.player.eyeHeight = 201.72;

    // Act
    const report = createSelf(game).report(0, 0);

    // Assert
    assert.deepEqual([report!.mode, Math.round(report!.height)], [mode, 200]);
  }
});

test('Report_ParachuteFolded_IsFalling', () => {
  // Arrange
  const game = Object.assign(createGame(), { mode: 'glide', glider: { isOpen: false } });

  // Act
  const folded = createSelf(game).report(0, 0)!.mode;
  game.glider.isOpen = true;
  const opened = createSelf(game).report(0, 0)!.mode;

  // Assert
  assert.deepEqual([folded, opened], ['fall', 'glide']);
});

test('Report_StandingStillThenCrouching_TellsAtOnce', () => {
  // Arrange
  const game = createGame();
  const self = createSelf(game);
  for (let i = 0; i < 5; i++) self.report(i * 50, i * 50);

  // Act
  (game.player as { stance?: string }).stance = 'crouch';
  const { stance, height } = self.report(250, 250)!;

  // Assert
  assert.deepEqual([stance, Math.round(height * 100) / 100], ['crouch', 1]);
});
