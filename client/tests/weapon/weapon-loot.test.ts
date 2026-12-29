// @ts-nocheck
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { loadCrates } from '../support/subjects/crates.ts';
import { startRig } from '../support/weapon-rig.ts';

const { cellsAround, placeCrate, START } = await loadCrates();

/** Ставит игрока у ближайшего ящика с этим оружием. */
const standAt = (rig, weapon: string) => {
  const crate = cellsAround(rig.game.player.x, rig.game.player.y, 2).map((cell) => placeCrate(rig.game, cell)).find((found) => found.weapon === weapon && rig.weapon);
  Object.assign(rig.game.player, { x: crate.x, y: crate.y - 1 });
  rig.frames(30);
  return { column: crate.column, row: crate.row };
};

const start = async (options?) => {
  const rig = await startRig({ outfit: START, overrides: { freeAt: (x, y) => [x, y] }, ...options });
  rig.game.player.yaw = 0;
  return rig;
};
const prompt = ({ find }) => (find('#loot').hidden ? null : find('#loot span').textContent);
const slots = ({ find }) => [...find('#arms').querySelectorAll('button, .free')].map(({ dataset }) => dataset.weapon ?? null);

test('Start_FreshPlayer_HoldsPistolAndHasFreeSlot', async () => {
  // Arrange
  // Act
  const rig = await start();

  // Assert
  assert.deepEqual([rig.weapon.state.name, slots(rig), prompt(rig)], ['pistol', ['pistol', null], null]);
});

test('Key_SlotIsFree_KeepsWeapon', async () => {
  // Arrange
  const rig = await start();

  // Act
  rig.key('Digit2');
  rig.wheel(100, 1000);

  // Assert
  assert.equal(rig.weapon.state.name, 'pistol');
});

test('NearCrate_KeyNotPressed_OnlyOffersWeapon', async () => {
  // Arrange
  const rig = await start();

  // Act
  standAt(rig, 'rifle');

  // Assert
  assert.deepEqual([prompt(rig), slots(rig)], ['Взять AR-15', ['pistol', null]]);
});

test('KeyE_NearCrateAlone_TakesWeaponInHandsAtOnce', async () => {
  // Arrange
  const rig = await start();
  standAt(rig, 'shotgun');
  rig.sounds();

  // Act
  const event = rig.key('KeyE');
  rig.frames(1);

  // Assert
  assert.deepEqual([rig.weapon.state.name, slots(rig), rig.weapon.ammo.shotgun], ['shotgun', ['pistol', 'shotgun'], { loaded: 7, reserve: 14 }]);
  assert.deepEqual([event.defaultPrevented, prompt(rig), rig.sounds().length > 0], [true, null, true]);
});

test('KeyE_FarFromCrate_IsLeftToEngine', async () => {
  // Arrange
  const rig = await start({ overrides: { freeAt: () => null } });

  // Act
  const event = rig.key('KeyE');

  // Assert
  assert.equal(event.defaultPrevented, false);
});

test('Prompt_NoFreeSlot_NamesBothWeapons', async () => {
  // Arrange
  const rig = await start();
  standAt(rig, 'rifle');
  rig.key('KeyE');

  // Act
  standAt(rig, 'shotgun');

  // Assert
  assert.equal(prompt(rig), 'Сменить AR-15 на дробовик');
});

test('Loot_Touched_TakesWeapon', async () => {
  // Arrange
  const rig = await start();
  standAt(rig, 'rifle');

  // Act
  rig.send(new PointerEvent('pointerdown', { bubbles: true, cancelable: true }), rig.find('#loot'));

  // Assert
  assert.equal(rig.weapon.state.name, 'rifle');
});

for (const [winner, own, name, text] of [['Player', true, 'rifle', null], ['Other', false, 'pistol', 'Тебя опередили']])
  test(`KeyE_ServerGivesCrateTo${winner}_Holds${name}`, async () => {
    // Arrange
    const asked = [];
    const rig = await start({ askCrate: (cell) => Boolean(asked.push(cell)) });
    const cell = standAt(rig, 'rifle');

    // Act
    rig.key('KeyE');
    rig.key('KeyE');
    const before = rig.weapon.state.name;
    rig.weapon.openCrate(cell, 180_000, own);
    rig.weapon.openCrate(cell, 180_000, own);
    rig.frames(1);

    // Assert
    assert.deepEqual([asked, before], [[cell], 'pistol']);
    assert.deepEqual([rig.weapon.state.name, prompt(rig)], [name, text]);
    if (own) assert.deepEqual(rig.weapon.ammo.rifle, { loaded: 30, reserve: 60 });
  });

test('KeyE_ServerSilent_AsksAgainLater', async () => {
  // Arrange
  let asked = 0;
  const rig = await start({ askCrate: () => Boolean(++asked) });
  standAt(rig, 'rifle');
  rig.key('KeyE');

  // Act
  rig.seconds(1.6);
  rig.key('KeyE');

  // Assert
  assert.equal(asked, 2);
});

for (const [name, change] of [['Car', ({ game }) => (game.mode = 'car')], ['Dead', ({ document }) => document.body.classList.add('dead')], ['OpenMap', ({ document }) => document.body.classList.add('mapon')]])
  test(`KeyE_${name}_TakesNothing`, async () => {
    // Arrange
    const rig = await start();
    standAt(rig, 'rifle');

    // Act
    change(rig);
    rig.frames(1);
    rig.key('KeyE');

    // Assert
    assert.deepEqual([rig.weapon.owned(), prompt(rig), rig.find('#crate').hidden], [['pistol'], null, true]);
  });

test('Mark_FreeSlot_LeadsToCrate', async () => {
  // Arrange
  const rig = await start();

  // Act
  rig.frames(30);

  // Assert
  assert.match(rig.find('#crate').textContent, /^\d+ м$/);
});

for (const [reserve, hidden] of [[29, false], [30, true]])
  test(`Mark_BothSlotsTakenAndReserve${reserve}_HiddenIs${hidden}`, async () => {
    // Arrange
    const rig = await start();
    standAt(rig, 'rifle');
    rig.key('KeyE');

    // Act
    rig.weapon.ammo.rifle.reserve = reserve;
    rig.frames(1);

    // Assert
    assert.equal(rig.find('#crate').hidden, hidden);
  });

test('DrawMap_CratesAround_MarksOnlyThoseOnMap', async () => {
  // Arrange
  const rig = await start();
  rig.frames(30);
  let marks = 0;
  const canvas = { beginPath() {}, rect: () => marks++, fill() {}, stroke() {} };

  // Act
  rig.weapon.drawMap(canvas, 1, 60);

  // Assert
  assert.ok(marks > 0 && marks < 25);
});
