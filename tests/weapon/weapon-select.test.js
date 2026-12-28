import assert from 'node:assert/strict';
import { test } from 'node:test';

import { startRig } from '../support/weapon-rig.js';

const KEYS = { rifle: 'Digit1', pistol: 'Digit2', shotgun: 'Digit3' };
const highlighted = ({ find }) => find('#arms button.on')?.dataset.weapon ?? null;

test('Start_FreshGame_HoldsLoadedRifle', async () => {
  // Arrange
  // Act
  const { weapon } = await startRig();

  // Assert
  assert.equal(weapon.state.name, 'rifle');
  assert.deepEqual(weapon.ammo, { pistol: { loaded: 15, reserve: 60 }, rifle: { loaded: 30, reserve: 120 }, shotgun: { loaded: 7, reserve: 28 } });
});

test('Start_FreshGame_ListsWeaponsForTouchButtons', async () => {
  // Arrange
  // Act
  const { weapons, icons } = (await startRig()).weapon;

  // Assert
  assert.deepEqual(Object.entries(weapons).map(([name, { capacity }]) => [name, capacity]), [['rifle', 30], ['pistol', 15], ['shotgun', 7]]);
  assert.deepEqual(Object.keys(icons).sort(), Object.keys(weapons).sort());
});

test('Start_NoWebgl_LeavesGameWithoutWeapon', async () => {
  // Arrange
  // Act
  const { weapon } = await startRig({ webgl: false });

  // Assert
  assert.equal(weapon, null);
});

test('Start_ShaderDoesNotCompile_Throws', async () => {
  // Arrange
  // Act
  const starting = startRig({ brokenShaders: true });

  // Assert
  await assert.rejects(starting);
});

for (const [name, code] of Object.entries(KEYS))
  test(`KeyDown_${code}_Takes${name}`, async () => {
    // Arrange
    const rig = await startRig();
    rig.weapon.select('rifle');

    // Act
    rig.key(code);
    rig.frames(1);

    // Assert
    assert.deepEqual([rig.weapon.state.name, highlighted(rig)], [name, name]);
  });

test('KeyDown_SameWeaponKey_PutsWeaponAway', async () => {
  // Arrange
  const rig = await startRig();

  // Act
  rig.key('Digit1');
  rig.frames(1);

  // Assert
  assert.deepEqual([rig.weapon.state.name, highlighted(rig), rig.find('#gun').hidden, rig.find('#ammo').hidden], [null, null, true, true]);
});

for (const [name, options] of [['Repeated', { repeat: true }], ['WithCtrl', { ctrlKey: true }], ['WithMeta', { metaKey: true }], ['WithAlt', { altKey: true }]])
  test(`KeyDown_${name}_KeepsWeapon`, async () => {
    // Arrange
    const rig = await startRig();

    // Act
    rig.key('Digit2', options);

    // Assert
    assert.equal(rig.weapon.state.name, 'rifle');
  });

test('KeyDown_TypingInField_KeepsWeapon', async () => {
  // Arrange
  const rig = await startRig();

  // Act
  rig.key('Digit2', {}, rig.find('#field'));

  // Assert
  assert.equal(rig.weapon.state.name, 'rifle');
});

test('KeyDown_InCar_KeepsWeapon', async () => {
  // Arrange
  const rig = await startRig();
  rig.game.mode = 'car';

  // Act
  rig.key('Digit2');

  // Assert
  assert.equal(rig.weapon.state.name, 'rifle');
});

for (const [deltaY, from, to] of [
  [100, 'rifle', 'pistol'], [100, 'pistol', 'shotgun'], [100, 'shotgun', 'rifle'],
  [-100, 'rifle', 'shotgun'], [-100, 'shotgun', 'pistol'], [100, null, 'rifle'], [-100, null, 'pistol'],
])
  test(`Wheel_By${deltaY}From${from}_Takes${to}`, async () => {
    // Arrange
    const rig = await startRig();
    rig.weapon.select('rifle');
    if (from) rig.weapon.select(from);

    // Act
    rig.wheel(deltaY, 1000);

    // Assert
    assert.equal(rig.weapon.state.name, to);
  });

test('Wheel_TinyScroll_KeepsWeapon', async () => {
  // Arrange
  const rig = await startRig();

  // Act
  rig.wheel(3, 1000);

  // Assert
  assert.equal(rig.weapon.state.name, 'rifle');
});

for (const [pause, name] of [[159, 'pistol'], [160, 'shotgun']])
  test(`Wheel_SecondScrollAfter${pause}Ms_EndsWith${name}`, async () => {
    // Arrange
    const rig = await startRig();
    rig.wheel(100, 1000);

    // Act
    rig.wheel(100, 1000 + pause);

    // Assert
    assert.equal(rig.weapon.state.name, name);
  });

test('Wheel_PointerFree_KeepsWeapon', async () => {
  // Arrange
  const rig = await startRig();
  rig.lockPointer(null);

  // Act
  rig.wheel(100, 1000);

  // Assert
  assert.equal(rig.weapon.state.name, 'rifle');
});

test('Wheel_InCar_KeepsWeapon', async () => {
  // Arrange
  const rig = await startRig();
  rig.game.mode = 'car';

  // Act
  rig.wheel(100, 1000);

  // Assert
  assert.equal(rig.weapon.state.name, 'rifle');
});

for (const [clicked, name] of [['shotgun', 'shotgun'], ['rifle', 'rifle']])
  test(`Click_On${clicked}Button_Holds${name}`, async () => {
    // Arrange
    const rig = await startRig();

    // Act
    rig.find(`[data-weapon="${clicked}"]`).click();

    // Assert
    assert.equal(rig.weapon.state.name, name);
  });

test('Click_BetweenButtons_KeepsWeapon', async () => {
  // Arrange
  const rig = await startRig();

  // Act
  rig.find('#arms').click();

  // Assert
  assert.equal(rig.weapon.state.name, 'rifle');
});

for (const [name, sound] of [['pistol', 'pistol-magazineOut'], ['rifle', 'rifle-magazineOut'], ['shotgun', 'rifle-magazineOut']])
  test(`Select_${name}_PlaysRaiseSound`, async () => {
    // Arrange
    const rig = await startRig();
    rig.weapon.select('rifle');
    rig.sounds();

    // Act
    rig.weapon.select(name);

    // Assert
    assert.deepEqual(rig.soundNames(), [sound]);
  });

test('Select_PutAway_IsSilent', async () => {
  // Arrange
  const rig = await startRig();
  rig.sounds();

  // Act
  rig.weapon.select('rifle');

  // Assert
  assert.deepEqual(rig.soundNames(), []);
});

test('Select_TriggerHeld_StopsFiring', async () => {
  // Arrange
  const rig = await startRig();
  rig.arm('rifle');
  rig.press();
  rig.frames(1);

  // Act
  rig.weapon.select('shotgun');
  rig.seconds(1);

  // Assert
  assert.equal(rig.weapon.ammo.shotgun.loaded, 7);
});

test('Select_JustTaken_ShootsOnlyAfterFifthOfSecond', async () => {
  // Arrange
  const rig = await startRig();
  rig.weapon.select('rifle');
  rig.weapon.select('rifle');
  rig.press();

  // Act
  rig.frames(11);
  const early = rig.weapon.ammo.rifle.loaded;
  rig.frames(2);

  // Assert
  assert.deepEqual([early, rig.weapon.ammo.rifle.loaded], [30, 29]);
});

test('Select_WhileAiming_StartsFromHip', async () => {
  // Arrange
  const rig = await startRig();
  rig.arm('rifle');
  rig.press(2);
  rig.seconds(1);

  // Act
  rig.weapon.select('pistol');

  // Assert
  assert.equal(rig.weapon.lookSpeed(), 1);
});

for (const mode of ['walk', 'roof', 'top', 'boat'])
  test(`Usable_Mode${mode}_IsTrue`, async () => {
    // Arrange
    const rig = await startRig();

    // Act
    rig.game.mode = mode;

    // Assert
    assert.equal(rig.weapon.usable(), true);
  });

for (const mode of ['car', 'cine', 'fly'])
  test(`Usable_Mode${mode}_IsFalse`, async () => {
    // Arrange
    const rig = await startRig();

    // Act
    rig.game.mode = mode;

    // Assert
    assert.equal(rig.weapon.usable(), false);
  });

const stops = {
  Tour: ({ document }) => document.body.classList.add('tour'),
  Photo: ({ document }) => document.body.classList.add('pho'),
  Cinema: ({ document }) => document.body.classList.add('cine'),
  BigMap: ({ document }) => document.body.classList.add('mapon'),
  Death: ({ document }) => document.body.classList.add('dead'),
  OpenMap: ({ find }) => find('#map').classList.add('on'),
  Car: ({ game }) => (game.mode = 'car'),
};

for (const [name, stop] of Object.entries(stops)) {
  test(`Frame_${name}WhileFiring_StopsShooting`, async () => {
    // Arrange
    const rig = await startRig();
    rig.arm('rifle');
    rig.press();
    rig.frames(2);
    const { loaded } = rig.weapon.ammo.rifle;

    // Act
    stop(rig);
    rig.seconds(1);

    // Assert
    assert.deepEqual([rig.weapon.usable(), rig.weapon.ammo.rifle.loaded, rig.weapon.state.trigger], [false, loaded, false]);
  });

  test(`Frame_${name}_HidesWeaponAndDrawsNothing`, async () => {
    // Arrange
    const rig = await startRig();

    // Act
    stop(rig);
    const drawn = rig.drawFrame();

    // Assert
    assert.deepEqual([drawn.length, ...['#gun', '#aim', '#arms', '#ammo'].map((selector) => rig.find(selector).hidden)], [0, true, true, true, true]);
  });
}

test('Frame_StopDuringReload_CancelsReload', async () => {
  // Arrange
  const rig = await startRig();
  rig.arm('pistol');
  rig.click();
  rig.weapon.reload();
  rig.seconds(0.5);

  // Act
  rig.document.body.classList.add('cine');
  rig.frames(1);
  rig.document.body.classList.remove('cine');
  rig.seconds(2);

  // Assert
  assert.deepEqual(rig.weapon.ammo.pistol, { loaded: 14, reserve: 60 });
});

test('Frame_StopWhileAiming_ForgetsAim', async () => {
  // Arrange
  const rig = await startRig();
  rig.arm('rifle');
  rig.press(2);
  rig.seconds(1);

  // Act
  rig.game.mode = 'car';
  rig.frames(1);
  rig.game.mode = 'walk';
  rig.seconds(1);

  // Assert
  assert.equal(rig.weapon.lookSpeed(), 1);
});

test('Frame_ReturnedFromCar_ShowsWeaponAgain', async () => {
  // Arrange
  const rig = await startRig();
  rig.game.mode = 'car';
  rig.frames(1);

  // Act
  rig.game.mode = 'walk';
  rig.frames(1);

  // Assert
  assert.deepEqual(['#gun', '#aim', '#arms', '#ammo'].map((selector) => rig.find(selector).hidden), [false, false, false, false]);
});

test('Frame_TouchScreen_HidesWeaponListButShowsWeapon', async () => {
  // Arrange
  const rig = await startRig({ world: { touch: true } });

  // Act
  rig.frames(1);

  // Assert
  assert.deepEqual([rig.find('#arms').hidden, rig.find('#gun').hidden], [true, false]);
});

for (const [time, idle] of [[2.4, false], [2.7, true]])
  test(`Frame_${time}SecondsAfterChange_ListIdleIs${idle}`, async () => {
    // Arrange
    const rig = await startRig();
    rig.weapon.select('rifle');

    // Act
    rig.seconds(time);

    // Assert
    assert.equal(rig.find('#arms').classList.contains('idle'), idle);
  });
