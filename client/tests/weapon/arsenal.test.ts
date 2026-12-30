import assert from 'node:assert/strict';
import { test } from 'node:test';

import { loadCrates } from '../support/subjects/crates.ts';
import type { Rounds } from '../../src/weapon/magazine.ts';

const { createArsenal } = await loadCrates();
const FULL = { slots: ['rifle', 'shotgun'], ammo: { rifle: { loaded: 30, reserve: 120 }, shotgun: { loaded: 7, reserve: 28 } } };

test('Create_FreshPlayer_HasPistolWithTwoMagazinesAndFreeSlot', () => {
  // Arrange
  // Act
  const { slots, ammo } = createArsenal();

  // Assert
  assert.deepEqual(slots, ['pistol', null]);
  assert.deepEqual(Object.entries(ammo as Record<string, Rounds>).filter(([, { loaded, reserve }]) => loaded || reserve), [['pistol', { loaded: 15, reserve: 15 }]]);
});

test('Take_FreeSlot_AddsLoadedWeaponAndPistolRounds', () => {
  // Arrange
  const { slots, ammo, take } = createArsenal();

  // Act
  const deal = take('rifle', 'pistol');

  // Assert
  assert.deepEqual([deal, slots], [{ kind: 'new', name: 'rifle' }, ['pistol', 'rifle']]);
  assert.deepEqual([ammo.rifle, ammo.pistol], [{ loaded: 30, reserve: 60 }, { loaded: 15, reserve: 45 }]);
});

for (const [held, slots] of [['pistol', ['shotgun', 'rifle']], ['rifle', ['pistol', 'shotgun']], [null, ['pistol', 'shotgun']]] as const)
  test(`Take_NoFreeSlotHolding${held}_LeavesTwoWeapons`, () => {
    // Arrange
    const arsenal = createArsenal();
    arsenal.take('rifle', 'pistol');

    // Act
    const { drop } = arsenal.take('shotgun', held);

    // Assert
    assert.deepEqual([arsenal.slots, drop, arsenal.ammo[drop]], [slots, held ?? 'rifle', { loaded: 0, reserve: 0 }]);
  });

test('Take_SameWeapon_AddsTwoMagazines', () => {
  // Arrange
  const { slots, ammo, take } = createArsenal();
  take('shotgun', 'pistol');
  ammo.shotgun.loaded = 1;

  // Act
  const { kind } = take('shotgun', 'shotgun');

  // Assert
  assert.deepEqual([kind, slots, ammo.shotgun], ['ammo', ['pistol', 'shotgun'], { loaded: 1, reserve: 28 }]);
});

test('Take_SameWeaponWithoutNeed_GivesNothing', () => {
  // Arrange
  const { take } = createArsenal(FULL);

  // Act
  const deal = take('rifle', 'rifle');

  // Assert
  assert.equal(deal, null);
});
