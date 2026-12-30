import assert from 'node:assert/strict';
import { test } from 'node:test';

import { createPoliceStand } from '../support/police-stand.ts';

const attacked = async (options?: Parameters<typeof createPoliceStand>[0]) => {
  const stand = await createPoliceStand(options);
  stand.attack('person');
  stand.runUntil(() => stand.alive().length > 0);
  return stand;
};

for (const screen of ['menu', 'mapon'])
  test(`Screen_${screen}Opened_FreezesWanted`, async () => {
    // Arrange
    const stand = await attacked();
    const [cop] = stand.alive();
    stand.run(0.1);
    const before = { unseen: stand.police.state.unseen, phase: cop.phase };

    // Act
    stand.document.body.classList.add(screen);
    stand.run(1);

    // Assert
    assert.deepEqual({ unseen: stand.police.state.unseen, phase: cop.phase }, before);
  });

for (const screen of ['menu', 'mapon'])
  test(`Screen_${screen}OpenedAmongOtherPlayers_PoliceKeepsShooting`, async () => {
    // Arrange
    const stand = await attacked({ crowded: () => true });
    stand.standOff(stand.alive()[0], 10);
    stand.document.body.classList.add(screen);
    const before = stand.town.shots.length;

    // Act
    stand.run(5);

    // Assert
    assert.ok(stand.town.shots.length > before);
  });

test('Death_WhilePoliceAttack_ClearsPoliceAtOnce', async () => {
  // Arrange
  const stand = await attacked();
  stand.standOff(stand.alive()[0], 10);

  // Act
  stand.town.health.state.dead = 0.5;
  stand.run(0.05);

  // Assert
  assert.equal(stand.police.state.level, 0);
  assert.equal(stand.cops().length, 0);
});

test('Fight_PlayerHidesNearby_CopLowersGunWithinSecond', async () => {
  // Arrange
  const stand = await attacked();
  const [cop] = stand.alive();
  stand.standOff(cop, 10);
  stand.runUntil(() => cop.aiming);

  // Act
  stand.town.blind = true;
  stand.run(1);

  // Assert
  assert.equal(cop.aiming, false);
});
