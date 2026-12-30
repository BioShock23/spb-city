import assert from 'node:assert/strict';
import { test } from 'node:test';

import { createPhone } from '../support/life-page.ts';
import type { Phone } from '../support/life-page.ts';

test('Start_WithMouse_DoesNotReactToButtons', async () => {
  // Arrange
  const phone = await createPhone({ touch: false });

  // Act
  phone.touch('fire');
  phone.frames(10);

  // Assert
  assert.deepEqual(phone.calls, []);
  assert.deepEqual(phone.shown(), []);
});

test('Fire_Touched_PullsTriggerAndCapturesFinger', async () => {
  // Arrange
  const phone = await createPhone();

  // Act
  const event = phone.touch('fire', 0, 0, 7);

  // Assert
  assert.deepEqual(phone.calls, [['pull']]);
  assert.deepEqual(phone.captured, [7]);
  assert.equal(event.defaultPrevented, true);
});

for (const type of ['pointerup', 'pointercancel', 'lostpointercapture'])
  test(`Fire_FingerEndsWith${type}_ReleasesTrigger`, async () => {
    // Arrange
    const phone = await createPhone();
    phone.touch('fire');

    // Act
    phone.lift('fire', 1, type);

    // Assert
    assert.equal(phone.named('release').length, 1);
  });

test('Fire_LiftedWithCaptureLost_ReleasesOnce', async () => {
  // Arrange
  const phone = await createPhone();
  phone.touch('fire');

  // Act
  phone.lift('fire');
  phone.lift('fire', 1, 'lostpointercapture');

  // Assert
  assert.equal(phone.named('release').length, 1);
});

test('Fire_OtherFingerLifted_KeepsTrigger', async () => {
  // Arrange
  const phone = await createPhone();
  phone.touch('fire', 0, 0, 1);

  // Act
  phone.lift('fire', 2);

  // Assert
  assert.deepEqual(phone.named('release'), []);
});

test('Fire_PageLosesFocus_ReleasesTrigger', async () => {
  // Arrange
  const phone = await createPhone();
  phone.touch('fire');

  // Act
  dispatchEvent(new Event('blur'));

  // Assert
  assert.equal(phone.named('release').length, 1);
});

test('Fire_FingerSlides_TurnsViewByEachStep', async () => {
  // Arrange
  const phone = await createPhone();
  phone.touch('fire', 100, 200);

  // Act
  phone.move('fire', 110, 195);
  phone.move('fire', 112, 215);

  // Assert
  assert.deepEqual(phone.named('look'), [['look', 10, -5], ['look', 2, 20]]);
});

test('Fire_OtherFingerSlides_DoesNotTurnView', async () => {
  // Arrange
  const phone = await createPhone();
  phone.touch('fire', 100, 200, 1);

  // Act
  phone.move('fire', 150, 200, 2);

  // Assert
  assert.deepEqual(phone.named('look'), []);
});

test('Fire_FingerSlidesAfterLift_DoesNotTurnView', async () => {
  // Arrange
  const phone = await createPhone();
  phone.touch('fire', 100, 200);
  phone.lift('fire');

  // Act
  phone.move('fire', 150, 200);

  // Assert
  assert.deepEqual(phone.named('look'), []);
});

for (const [name, state, ammo, pulls] of [
  ['WeaponReady', { cooldown: -0.13 }, {}, 1],
  ['PauseNotOver', { cooldown: -0.11 }, {}, 0],
  ['TriggerStillPulled', { trigger: true }, {}, 0],
  ['Reloading', { reload: {} }, {}, 0],
  ['MagazineEmpty', {}, { rifle: { loaded: 0, reserve: 60 } }, 0],
] as const)
  test(`Fire_HeldWhile${name}_${pulls ? 'ShootsAgain' : 'DoesNotShoot'}`, async () => {
    // Arrange
    const phone = await createPhone({ state, ammo });
    phone.touch('fire');
    phone.calls.length = 0;

    // Act
    phone.frame();

    // Assert
    assert.equal(phone.named('pull').length, pulls);
  });

test('Fire_NotHeld_DoesNotShoot', async () => {
  // Arrange
  const phone = await createPhone();

  // Act
  phone.frames(30);

  // Assert
  assert.deepEqual(phone.named('pull'), []);
});

test('Fire_WeaponBecomesUnusable_ReleasesTriggerOnce', async () => {
  // Arrange
  const phone = await createPhone();
  phone.touch('fire');

  // Act
  phone.weapon.usable = () => false;
  phone.frames(3);

  // Assert
  assert.equal(phone.named('release').length, 1);
});

test('Sight_TouchedTwice_TogglesAiming', async () => {
  // Arrange
  const phone = await createPhone();
  const held = () => phone.button('sight').classList.contains('held');

  // Act
  phone.touch('sight');
  phone.frame();
  const first = [phone.weapon.state.aiming, held()];
  phone.touch('sight');
  phone.frame();

  // Assert
  assert.deepEqual(first, [true, true]);
  assert.deepEqual([phone.weapon.state.aiming, held()], [false, false]);
});

test('Load_Touched_Reloads', async () => {
  // Arrange
  const phone = await createPhone();

  // Act
  phone.touch('load');

  // Assert
  assert.deepEqual(phone.calls, [['reload']]);
});

for (const [current, asked] of [['', 'pistol'], ['pistol', 'rifle'], ['rifle', 'rifle']] as const)
  test(`Swap_With${current || 'EmptyHands'}_Selects${asked}`, async () => {
    // Arrange
    const phone = await createPhone({ state: { name: current } });

    // Act
    phone.touch('swap');

    // Assert
    assert.deepEqual(phone.calls, [['select', asked]]);
  });

test('View_Touched_ChangesCarView', async () => {
  // Arrange
  const phone = await createPhone();

  // Act
  phone.touch('view');

  // Assert
  assert.deepEqual(phone.calls, [['nextView']]);
});

test('Buttons_LongPress_DoNotOpenBrowserMenu', async () => {
  // Arrange
  await createPhone();
  const event = new MouseEvent('contextmenu', { bubbles: true, cancelable: true });

  // Act
  document.getElementById('fire')!.dispatchEvent(event);

  // Assert
  assert.equal(event.defaultPrevented, true);
});

test('Buttons_Page_ContainHandbrakeForEngine', async () => {
  // Arrange
  const phone = await createPhone();

  // Act
  const handbrake = phone.button('hbr');

  // Assert
  assert.equal(handbrake.tagName, 'BUTTON');
});

for (const [name, options, shown] of [
  ['Armed', {}, ['fire', 'sight', 'load', 'swap']],
  ['EmptyHands', { state: { name: '' } }, ['swap']],
  ['FullMagazine', { ammo: { rifle: { loaded: 30, reserve: 60 } } }, ['fire', 'sight', 'swap']],
  ['NoReserve', { ammo: { rifle: { loaded: 5, reserve: 0 } } }, ['fire', 'sight', 'swap']],
  ['Reloading', { state: { reload: {} } }, ['fire', 'sight', 'swap']],
] as const)
  test(`Buttons_${name}_ShowOnlyUseful`, async () => {
    // Arrange
    const phone = await createPhone(options);

    // Act
    phone.frame();

    // Assert
    assert.deepEqual(phone.shown(), shown);
    assert.equal(phone.body.classList.contains('armed'), name !== 'EmptyHands');
  });

for (const [name, disable] of [
  ['WeaponUnusable', (phone: Phone) => (phone.weapon.usable = () => false)],
  ['StickHidden', (phone: Phone) => phone.stick.classList.remove('on')],
] as const)
  test(`Buttons_${name}_AreHidden`, async () => {
    // Arrange
    const phone = await createPhone({ state: { aiming: true } });

    // Act
    disable(phone);
    phone.frame();

    // Assert
    assert.deepEqual(phone.shown(), []);
    assert.equal(phone.button('sight').classList.contains('held'), false);
    assert.equal(phone.body.classList.contains('armed'), false);
  });

const swapView = (phone: Phone) => {
  const button = phone.button('swap');
  return { gun: button.querySelector<HTMLElement>('[data-gun]')?.dataset.gun, loaded: button.querySelector('b')?.textContent, reserve: button.querySelector('span')?.textContent, low: button.classList.contains('low') };
};

test('Swap_AfterShotsAndChange_ShowsCurrentWeaponAndAmmo', async () => {
  // Arrange
  const phone = await createPhone();
  const before = swapView(phone);

  // Act
  phone.weapon.ammo.rifle.loaded = 19;
  phone.frame();
  const afterShot = swapView(phone);
  phone.weapon.state.name = 'pistol';
  phone.frame();

  // Assert
  assert.deepEqual(before, { gun: 'rifle', loaded: '20', reserve: '60', low: false });
  assert.deepEqual(afterShot, { gun: 'rifle', loaded: '19', reserve: '60', low: false });
  assert.deepEqual(swapView(phone), { gun: 'pistol', loaded: '12', reserve: '24', low: false });
});

test('Swap_EmptyHands_ShowsNoAmmo', async () => {
  // Arrange
  const phone = await createPhone();

  // Act
  phone.weapon.state.name = '';
  phone.frame();

  // Assert
  assert.deepEqual(swapView(phone), { gun: undefined, loaded: undefined, reserve: undefined, low: false });
});

for (const [loaded, low] of [[3, true], [4, false]] as const)
  test(`Swap_${loaded}OfTwelveRoundsLeft_${low ? 'Warns' : 'LooksNormal'}`, async () => {
    // Arrange
    const phone = await createPhone({ state: { name: 'pistol' }, ammo: { pistol: { loaded, reserve: 24 } } });

    // Act
    phone.frame();

    // Assert
    assert.equal(swapView(phone).low, low);
  });

for (const type of ['gesturestart', 'gesturechange', 'dblclick'])
  for (const [device, touch] of [['Phone', true], ['Computer', false]] as const)
    test(`Page_${type}On${device}_${touch ? 'DoesNotZoom' : 'IsLeftToBrowser'}`, async () => {
      // Arrange
      const phone = await createPhone({ touch });
      const event = new Event(type, { bubbles: true, cancelable: true });

      // Act
      phone.body.dispatchEvent(event);

      // Assert
      assert.equal(event.defaultPrevented, touch);
    });

test('Swap_NothingCarried_IsHidden', async () => {
  // Arrange
  const phone = await createPhone({ state: { name: null }, owned: [] });

  // Act
  phone.frame();

  // Assert
  assert.deepEqual(phone.shown(), []);
});
