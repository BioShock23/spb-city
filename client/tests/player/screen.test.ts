// @ts-nocheck
import { test } from 'node:test';

import { matchesGolden } from '../support/golden.ts';
import { createPlayer } from '../support/life-player.ts';

test('Step_HealthyPlayer_PageAndStylesAsBefore', async () => {
  // Arrange
  const player = await createPlayer();

  // Act
  player.advance(1 / 60);

  // Assert
  matchesGolden('player/health-page', { head: document.head.innerHTML, body: document.body.innerHTML });
});
