import assert from 'node:assert/strict';
import { test } from 'node:test';

import { startRig } from '../support/weapon-rig.js';

const CAPACITY = { pistol: 15, rifle: 30, shotgun: 7 };
const armed = async (name, store, options) => {
  const rig = await startRig(options);
  rig.arm(name);
  Object.assign(rig.weapon.ammo[name], store);
  return rig;
};
const reloading = (rig) => Boolean(rig.weapon.state.reload);

const COURSES = [
  { name: 'pistol', loaded: 5, duration: 1.35, sounds: ['magazineOut', 'magazineIn'] },
  { name: 'pistol', loaded: 0, duration: 1.7, sounds: ['magazineOut', 'magazineIn', 'bolt'] },
  { name: 'rifle', loaded: 5, duration: 1.95, sounds: ['magazineOut', 'magazineIn'] },
  { name: 'rifle', loaded: 0, duration: 2.4, sounds: ['magazineOut', 'magazineIn', 'bolt'] },
  { name: 'shotgun', loaded: 5, duration: 1.63, sounds: ['shell', 'shell'] },
  { name: 'shotgun', loaded: 0, duration: 4.63, sounds: [...Array(7).fill('shell'), 'pump'] },
];

for (const { name, loaded, duration, sounds } of COURSES) {
  test(`Reload_${name}With${loaded}Loaded_FillsFromReserveWithSounds`, async () => {
    // Arrange
    const rig = await armed(name, { loaded, reserve: 28 });
    rig.weapon.reload();

    // Act
    rig.seconds(duration + 0.1);

    // Assert
    const moved = Math.min(28, CAPACITY[name] - loaded);
    assert.deepEqual(rig.weapon.ammo[name], { loaded: loaded + moved, reserve: 28 - moved });
    assert.deepEqual(rig.soundNames(), sounds.map((step) => `${name}-${step}`));
  });

  test(`Reload_${name}With${loaded}Loaded_Takes${duration}Seconds`, async () => {
    // Arrange
    const rig = await armed(name, { loaded });
    rig.weapon.reload();

    // Act
    rig.seconds(duration - 0.05);
    const before = reloading(rig);
    rig.seconds(0.1);

    // Assert
    assert.deepEqual([before, reloading(rig)], [true, false]);
  });
}

for (const [name, store] of [['Full', { loaded: 15 }], ['NoReserve', { loaded: 3, reserve: 0 }]])
  test(`Reload_${name}_DoesNotStart`, async () => {
    // Arrange
    const rig = await armed('pistol', store);

    // Act
    rig.weapon.reload();

    // Assert
    assert.equal(reloading(rig), false);
  });

test('Reload_ReserveSmallerThanMagazine_LoadsWhatIsLeft', async () => {
  // Arrange
  const rig = await armed('pistol', { loaded: 4, reserve: 6 });

  // Act
  rig.weapon.reload();
  rig.seconds(1.5);

  // Assert
  assert.deepEqual(rig.weapon.ammo.pistol, { loaded: 10, reserve: 0 });
});

test('Reload_ShotgunReserveOfTwo_LoadsTwoShells', async () => {
  // Arrange
  const rig = await armed('shotgun', { loaded: 1, reserve: 2 });

  // Act
  rig.weapon.reload();
  rig.seconds(5);

  // Assert
  assert.deepEqual([rig.weapon.ammo.shotgun, rig.soundNames()], [{ loaded: 3, reserve: 0 }, ['shotgun-shell', 'shotgun-shell']]);
});

test('Reload_AlreadyReloading_DoesNotRestart', async () => {
  // Arrange
  const rig = await armed('pistol', { loaded: 5 });
  rig.weapon.reload();
  rig.seconds(1);

  // Act
  rig.weapon.reload();
  rig.seconds(0.4);

  // Assert
  assert.equal(reloading(rig), false);
});

test('Reload_InCar_DoesNotStart', async () => {
  // Arrange
  const rig = await armed('pistol', { loaded: 5 });
  rig.game.mode = 'car';

  // Act
  rig.weapon.reload();

  // Assert
  assert.equal(reloading(rig), false);
});

test('Reload_NoWeaponInHands_DoesNotStart', async () => {
  // Arrange
  const rig = await armed('pistol', { loaded: 5 });
  rig.weapon.select('pistol');

  // Act
  rig.weapon.reload();

  // Assert
  assert.equal(reloading(rig), false);
});

test('Frame_MagazineEmptied_ReloadsByItselfAfterPause', async () => {
  // Arrange
  const rig = await armed('pistol', { loaded: 1 });
  rig.click();

  // Act
  rig.seconds(0.2);
  const early = reloading(rig);
  rig.seconds(0.15);

  // Assert
  assert.deepEqual([early, reloading(rig)], [false, true]);
});

for (const name of ['pistol', 'rifle'])
  test(`Press_During${name}Reload_IsIgnored`, async () => {
    // Arrange
    const rig = await armed(name, { loaded: 5 });
    rig.weapon.reload();
    rig.seconds(0.3);

    // Act
    rig.press();
    rig.seconds(0.5);

    // Assert
    assert.deepEqual([rig.weapon.ammo[name].loaded, reloading(rig)], [5, true]);
  });

test('Reload_WhileFiring_ReleasesTrigger', async () => {
  // Arrange
  const rig = await armed('rifle');
  rig.press();
  rig.frames(2);

  // Act
  rig.weapon.reload();
  rig.seconds(3);

  // Assert
  assert.equal(rig.weapon.ammo.rifle.loaded, 30);
});

test('Press_DuringShotgunReload_InterruptsAndShoots', async () => {
  // Arrange
  const rig = await armed('shotgun', { loaded: 2 });
  rig.weapon.reload();
  rig.seconds(0.8);
  rig.sounds();

  // Act
  rig.press();
  const interrupted = !reloading(rig);
  rig.seconds(0.2);

  // Assert
  assert.deepEqual([interrupted, rig.weapon.ammo.shotgun, rig.soundNames()], [true, { loaded: 2, reserve: 27 }, ['shotgun-shot']]);
});

test('Press_DuringShotgunReloadFromEmpty_PumpsBeforeShooting', async () => {
  // Arrange
  const rig = await armed('shotgun', { loaded: 0 });
  rig.weapon.reload();
  rig.seconds(0.8);
  rig.sounds();

  // Act
  rig.press();
  rig.seconds(0.4);
  const early = rig.soundNames();
  rig.seconds(0.1);

  // Assert
  assert.deepEqual([early, rig.soundNames(), rig.weapon.ammo.shotgun.loaded], [['shotgun-pump'], ['shotgun-shot'], 0]);
});

test('Press_ShotgunReloadBeforeFirstShell_ClicksAndContinues', async () => {
  // Arrange
  const rig = await armed('shotgun', { loaded: 0 });
  rig.weapon.reload();
  rig.seconds(0.3);

  // Act
  rig.press();

  // Assert
  assert.deepEqual([reloading(rig), rig.weapon.ammo.shotgun.loaded], [true, 0]);
});

test('Reload_ShotgunEmptied_LastCaseNeverFliesOut', async () => {
  // Arrange
  const rig = await armed('shotgun', { loaded: 1, reserve: 1 });
  rig.click();

  // Act
  rig.seconds(4);

  // Assert
  assert.deepEqual([rig.weapon.ammo.shotgun.loaded, rig.scattered().shells.length], [1, 0]);
});

test('Select_DuringReload_CancelsReload', async () => {
  // Arrange
  const rig = await armed('pistol', { loaded: 5 });
  rig.weapon.reload();
  rig.seconds(0.5);

  // Act
  rig.arm('rifle');
  rig.arm('pistol');

  // Assert
  assert.deepEqual(rig.weapon.ammo.pistol, { loaded: 5, reserve: 60 });
});

test('Reload_EmptyPistol_ClosesSlideAtTheEnd', async () => {
  // Arrange
  const rig = await armed('pistol', { loaded: 1 });
  rig.click();

  // Act
  rig.seconds(3);

  // Assert
  assert.ok(rig.drawFrame().find(({ mesh }) => mesh === 'pistol slide').uniforms.shift[2] < 1e-6);
});

for (const name of ['pistol', 'rifle'])
  test(`Reload_${name}_DropsOldMagazineForMoment`, async () => {
    // Arrange
    const rig = await armed(name, { loaded: 5 });
    const magazines = () => rig.drawFrame().filter(({ mesh }) => mesh === `${name} magazine`).length;
    rig.weapon.reload();

    // Act
    rig.seconds(0.2);
    const fitted = magazines();
    rig.seconds(0.7);
    const twoAtOnce = magazines();
    rig.seconds(1.3);

    // Assert
    assert.deepEqual([fitted, twoAtOnce, magazines()], [1, 2, 1]);
  });

test('KeyR_MagazineNotFull_ReloadsAndHidesKeyFromEngine', async () => {
  // Arrange
  const rig = await armed('pistol', { loaded: 5 });
  let seen = 0;
  addEventListener('keydown', () => seen++);

  // Act
  rig.key('KeyR');

  // Assert
  assert.deepEqual([reloading(rig), seen], [true, 0]);
});

test('KeyR_Repeated_HidesKeyButDoesNotReload', async () => {
  // Arrange
  const rig = await armed('pistol', { loaded: 5 });
  let seen = 0;
  addEventListener('keydown', () => seen++);

  // Act
  rig.key('KeyR', { repeat: true });

  // Assert
  assert.deepEqual([reloading(rig), seen], [false, 0]);
});

const REFUSALS = {
  WithCtrl: (rig) => rig.key('KeyR', { ctrlKey: true }),
  WithMeta: (rig) => rig.key('KeyR', { metaKey: true }),
  WithAlt: (rig) => rig.key('KeyR', { altKey: true }),
  InField: (rig) => rig.key('KeyR', {}, rig.find('#field')),
  InMenu(rig) {
    rig.document.body.classList.add('menu');
    rig.key('KeyR');
  },
  InCar(rig) {
    rig.game.mode = 'car';
    rig.key('KeyR');
  },
};

for (const [name, press] of Object.entries(REFUSALS))
  test(`KeyR_${name}_LeavesKeyToEngine`, async () => {
    // Arrange
    const rig = await armed('pistol', { loaded: 5 });
    let seen = 0;
    addEventListener('keydown', () => seen++);

    // Act
    press(rig);

    // Assert
    assert.deepEqual([reloading(rig), seen], [false, 1]);
  });

const nearCrate = async (stores) => {
  const places = [[20, 0]];
  const rig = await startRig({ overrides: { freeAt: () => places.shift() ?? null } });
  rig.arm('pistol');
  for (const [name, store] of Object.entries(stores)) Object.assign(rig.weapon.ammo[name], store);
  return rig;
};

test('Crate_Reached_AddsTwoMagazinesToEachWeaponUpToReserve', async () => {
  // Arrange
  const rig = await nearCrate({ pistol: { reserve: 10 }, rifle: { reserve: 100 }, shotgun: { reserve: 0 } });
  const reserves = () => Object.fromEntries(Object.entries(rig.weapon.ammo).map(([name, { reserve }]) => [name, reserve]));

  // Act
  rig.game.pl.x = 20;
  rig.frames(1);

  // Assert
  assert.deepEqual(reserves(), { pistol: 40, rifle: 120, shotgun: 14 });
  assert.deepEqual([rig.soundNames(), rig.scattered().crates.length], [['shotgun-shell'], 0]);
});

test('Crate_ReachedWithFullReserve_StaysOnGround', async () => {
  // Arrange
  const rig = await nearCrate({ pistol: { loaded: 1 } });

  // Act
  rig.game.pl.x = 20;
  rig.frames(1);

  // Assert
  assert.deepEqual([rig.soundNames(), rig.scattered().crates.length], [[], 1]);
});

test('Crate_ReachedWhileMapIsOpen_StaysOnGround', async () => {
  // Arrange
  const rig = await nearCrate({ pistol: { reserve: 0 } });
  rig.document.body.classList.add('mapon');

  // Act
  rig.game.pl.x = 20;
  rig.frames(1);

  // Assert
  assert.equal(rig.weapon.ammo.pistol.reserve, 0);
});

for (const [reserve, hidden] of [[14, false], [15, true]])
  test(`CrateMark_Reserve${reserve}_HiddenIs${hidden}`, async () => {
    // Arrange
    const rig = await nearCrate({ pistol: { reserve } });

    // Act
    rig.frames(1);

    // Assert
    assert.equal(rig.find('#crate').hidden, hidden);
  });

test('CrateMark_NotWalking_IsHidden', async () => {
  // Arrange
  const rig = await nearCrate({ pistol: { reserve: 0 } });
  rig.game.mode = 'roof';

  // Act
  rig.frames(1);

  // Assert
  assert.equal(rig.find('#crate').hidden, true);
});

const VIEWS = { Ahead: [0, 20, 640, 390], FarRight: [30, 1, 1152, null], Behind: [2, -20, 1152, 432], FarLeft: [-30, 1, 128, null] };
for (const [name, [x, y, left, top]] of Object.entries(VIEWS))
  test(`CrateMark_Crate${name}_PointsAtIt`, async () => {
    // Arrange
    const places = [[x, y]];
    const rig = await startRig({ overrides: { freeAt: () => places.shift() ?? null } });
    rig.arm('pistol');
    rig.weapon.ammo.pistol.reserve = 0;

    // Act
    rig.frames(1);

    // Assert
    const { textContent, style: { transform } } = rig.find('#crate');
    const [at, height] = transform.match(/-?[\d.]+(?=px)/g).map(Number).map(Math.round);
    assert.deepEqual([at, top && height, Number.parseInt(textContent, 10)], [left, top, Math.round(Math.hypot(x, y))]);
  });

const counter = (rig) => {
  const { children: [loaded, reserve], classList } = rig.find('#ammo');
  return { loaded: loaded.textContent, reserve: reserve.textContent.match(/\d+/)[0], marks: ['low', 'none', 'fill'].filter((name) => classList.contains(name)) };
};

for (const [name, store, marks] of [
  ['Plenty', { loaded: 4, reserve: 60 }, []], ['Low', { loaded: 3, reserve: 60 }, ['low']], ['NoReserve', { loaded: 9, reserve: 0 }, ['none']],
])
  test(`Counter_${name}_ShowsAmmoAndMarks`, async () => {
    // Arrange
    const rig = await armed('pistol', store);

    // Act
    rig.frames(1);

    // Assert
    assert.deepEqual(counter(rig), { loaded: String(store.loaded), reserve: String(store.reserve), marks });
  });

test('Counter_DuringReload_IsMarkedFilling', async () => {
  // Arrange
  const rig = await armed('pistol', { loaded: 9 });
  rig.weapon.reload();

  // Act
  rig.frames(1);

  // Assert
  assert.deepEqual(counter(rig).marks, ['fill']);
});

test('Select_OldMagazineFalling_RemovesIt', async () => {
  // Arrange
  const rig = await armed('pistol', { loaded: 5 });
  rig.weapon.reload();
  rig.seconds(0.4);

  // Act
  rig.weapon.select('rifle');

  // Assert
  assert.equal(rig.drawFrame().some(({ mesh }) => mesh === 'pistol magazine'), false);
});

test('Press_DuringShotgunReloadFromEmpty_ThrowsOldCase', async () => {
  // Arrange
  const rig = await armed('shotgun', { loaded: 0 });
  rig.weapon.reload();
  rig.seconds(0.8);

  // Act
  rig.press();
  rig.seconds(0.3);

  // Assert
  assert.equal(rig.scattered().shells.length, 1);
});
