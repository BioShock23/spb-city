import assert from 'node:assert/strict';
import { test } from 'node:test';

import { createPlayer } from '../support/life-player.ts';
import type { PlayerDouble } from '../support/life-player.ts';

const createFighter = (overrides?: object, listeners?: object) => createPlayer(overrides, { mortal: true, ...listeners });
const isBarShown = ({ bar }: PlayerDouble) => bar.classList.contains('on');

test('Step_LongAfterHurt_DoesNotHeal', async () => {
  // Arrange
  const player = await createFighter();
  player.health.hurt(60, 'Тест');

  // Act
  player.advance(20);

  // Assert
  assert.equal(player.left(), 40);
});

test('Step_Unhurt_BarIsAlwaysShown', async () => {
  // Arrange
  const player = await createFighter();

  // Act
  player.advance(5);

  // Assert
  assert.equal(isBarShown(player), true);
});

test('Step_AfterDeath_StaysOutWithoutRevival', async () => {
  // Arrange
  const player = await createFighter();
  player.die();
  player.advance(2.9);
  const falling = player.body.classList.contains('dead');

  // Act
  player.advance(5);

  // Assert
  const { dead, out, value } = player.health.state;
  assert.deepEqual([falling, player.body.classList.contains('dead'), dead, out, value], [true, false, 0, true, 0]);
  assert.deepEqual([player.calls('tp'), isBarShown(player), Number(document.getElementById('wound')!.style.opacity)], [[], false, 0]);
});

test('Step_Out_KeysDoNotMovePlayerAndNothingHurts', async () => {
  // Arrange
  const player = await createFighter();
  player.die();
  player.advance(4);
  player.game.keys.KeyW = true;

  // Act
  player.advance(1 / 60);
  player.health.heal(50);
  player.health.struck(30, 'Тест');

  // Assert
  assert.deepEqual([player.game.keys.KeyW, player.health.hurt(10, 'Тест'), player.left()], [false, false, 0]);
});

test('Reset_AfterDeath_PlayerIsHealthyAndCanBeHurtAtOnce', async () => {
  // Arrange
  const player = await createFighter();
  player.die();
  player.advance(4);

  // Act
  player.health.reset();
  player.advance(1 / 60);
  player.health.hurt(30, 'Тест');

  // Assert
  assert.deepEqual([player.left(), player.health.state.out, player.body.classList.contains('out')], [70, false, false]);
});

test('Reset_ProtectedPlayer_StaysProtected', async () => {
  // Arrange
  const player = await createFighter();
  player.health.protect(true);

  // Act
  player.health.reset();
  player.health.hurt(30, 'Тест');

  // Assert
  assert.equal(player.left(), 100);
});

test('Heal_ServerDecides_NeverAboveFull', async () => {
  // Arrange
  const player = await createFighter();
  player.health.hurt(60, 'Тест');

  // Act
  player.health.heal(90);

  // Assert
  assert.equal(player.left(), 90);
});

for (const mode of ['plane', 'glide'])
  test(`Land_In${mode}Mode_DoesNotHurt`, async () => {
    // Arrange
    const player = await createFighter({ mode });

    // Act
    player.health.land(40);

    // Assert
    assert.equal(player.left(), 100);
  });

test('Land_InBattle_HurtsAndTellsServerUnlessProtected', async () => {
  // Arrange
  const told: number[] = [];
  const player = await createFighter({}, { onHurt: (left: number) => told.push(Math.round(left)) });
  player.health.protect(true);
  player.health.land(15.25);

  // Act
  player.health.protect(false);
  player.health.land(15.25);

  // Assert
  assert.deepEqual([told, Math.round(player.left())], [[50], 50]);
});

test('Struck_Softly_DoesNotShakeOrSound', async () => {
  // Arrange
  const player = await createFighter();

  // Act
  player.health.struck(95, 'Тест', { soft: true });
  player.advance(1 / 60);

  // Assert
  assert.deepEqual([player.left(), player.game.player.shake ?? 0, player.calls('SN.hit')], [95, 0, []]);
  assert.ok(Number(document.getElementById('wound')!.style.opacity) > 0.1);
});
