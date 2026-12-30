import assert from 'node:assert/strict';
import { test } from 'node:test';

import { matchesGolden } from '../support/golden.ts';
import { createPlayer } from '../support/life-player.ts';
import type { Camera } from 'three';
import type { PlayerDouble } from '../support/life-player.ts';

const near = (actual: number, expected: number, gap = 1e-6) => assert.ok(Math.abs(actual - expected) < gap, `${actual} вместо ${expected}`);

for (const [speed, left] of [[0, 100], [10.5, 100], [11.45, 90], [15.25, 50], [20, 0], [40, 0]] as const)
  test(`Land_At${speed}MetresPerSecond_Leaves${left}Health`, async () => {
    // Arrange
    const player = await createPlayer();

    // Act
    player.health.land(speed);

    // Assert
    near(player.left(), left);
  });

for (const [speed, left] of [[9, 100], [11.3, 90], [20.5, 50], [32, 0]] as const)
  test(`Crash_At${speed}MetresPerSecond_Leaves${left}Health`, async () => {
    // Arrange
    const player = await createPlayer({ mode: 'car' });

    // Act
    player.health.crash(speed);

    // Assert
    near(player.left(), left);
  });

for (const [seconds, left] of [[0.4, 75], [0.6, 50]] as const)
  test(`Crash_Again${seconds}SecondsLater_Leaves${left}Health`, async () => {
    // Arrange
    const player = await createPlayer({ mode: 'car' });
    player.health.crash(14.75);
    player.advance(seconds);

    // Act
    player.health.crash(14.75);

    // Assert
    near(player.left(), left);
  });

test('Crash_AfterHarmlessTouch_StillHurts', async () => {
  // Arrange
  const player = await createPlayer({ mode: 'car' });
  player.health.crash(5);

  // Act
  player.health.crash(14.75);

  // Assert
  near(player.left(), 75);
});

for (const [name, car, left] of [
  ['CreepingCar', { vx: 2, vy: 0 }, 100],
  ['CarWithVelocity', { vx: 0, vy: 9 }, 50],
  ['CarWithSpeedAndYaw', { speed: 9, yaw: 1 }, 50],
  ['ParkedCar', {}, 100],
  ['FastCar', { vx: 16, vy: 0 }, 0],
] as const)
  test(`Step_${name}OnPlayer_Leaves${left}Health`, async () => {
    // Arrange
    const player = await createPlayer({ cars: [{ x: 0, y: 0, ...car }] });

    // Act
    player.advance(1 / 60);

    // Assert
    near(player.left(), left);
  });

for (const [name, car, hits] of [
  ['CarSideWithinReach', { x: 1.24 }, true],
  ['CarSideOutOfReach', { x: 1.26 }, false],
  ['CarNoseWithinReach', { y: -2.49 }, true],
  ['CarNoseOutOfReach', { y: -2.51 }, false],
  ['TurnedCarNoseWithinReach', { x: -2.49, yaw: Math.PI / 2 }, true],
  ['BusSideWithinReach', { x: 1.59, bus: true }, true],
  ['BusSideOutOfReach', { x: 1.61, bus: true }, false],
  ['BusNoseWithinReach', { y: -6.19, bus: true }, true],
  ['BusNoseOutOfReach', { y: -6.21, bus: true }, false],
  ['CarJustBelowPlayer', { z: -1.39 }, true],
  ['CarUnderBridge', { z: -1.41 }, false],
  ['BusUnderPlayer', { z: -2.9, bus: true }, true],
] as const)
  test(`Step_${name}_${hits ? 'Hurts' : 'Misses'}`, async () => {
    // Arrange
    const player = await createPlayer({ cars: [{ x: 0, y: 0, vx: 9, vy: 0, ...car }] });

    // Act
    player.advance(1 / 60);

    // Assert
    assert.equal(player.left() < 100, hits);
  });

test('Step_CarFromParkedListRollsOverPlayer_Hurts', async () => {
  // Arrange
  const player = await createPlayer({ still: [{ x: 0, y: 0, speed: 9 }] });

  // Act
  player.advance(1 / 60);

  // Assert
  near(player.left(), 50);
});

for (const mode of ['roof', 'car', 'fly'])
  test(`Step_CarOnPlayerIn${mode}Mode_DoesNotHurt`, async () => {
    // Arrange
    const player = await createPlayer({ mode, cars: [{ x: 0, y: 0, vx: 9, vy: 0 }] });

    // Act
    player.advance(0.5);

    // Assert
    assert.equal(player.left(), 100);
  });

test('Step_CarStaysOnPlayer_HurtsOnce', async () => {
  // Arrange
  const player = await createPlayer({ cars: [{ x: 0, y: 0, vx: 0, vy: 4.8 }], isInsideBuilding: () => true });

  // Act
  player.advance(3);

  // Assert
  near(player.left(), 80);
});

for (const [seconds, left] of [[0.8, 80], [1.2, 60]] as const)
  test(`Step_SameCarReturnsAfter${seconds}Seconds_Leaves${left}Health`, async () => {
    // Arrange
    const car = { x: 0, y: 0, vx: 0, vy: 4.8 };
    const player = await createPlayer({ cars: [car], isInsideBuilding: () => true });
    player.advance(1 / 60);
    car.x = 50;
    player.advance(seconds);

    // Act
    car.x = 0;
    player.advance(1 / 60);

    // Assert
    near(player.left(), left);
  });

test('Step_CarHitsPlayer_ThrowsHimAlongAsBefore', async () => {
  // Arrange
  const player = await createPlayer({ cars: [{ x: 0, y: -2, vx: 3, vy: 8 }] });
  const path = [];

  // Act
  for (let i = 0; i < 20; i++) {
    player.advance(0.1);
    path.push([player.game.player.x, player.game.player.y]);
  }

  // Assert
  assert.ok(player.game.player.y > 1);
  matchesGolden('player/thrown', path);
});

for (const [name, overrides] of [['Wall', { isInsideBuilding: (x: number, y: number) => y > 0.5 }], ['Water', { ground: (x: number, y: number) => (y > 0.5 ? null : 0) }]] as const)
  test(`Step_CarThrowsPlayerInto${name}_HeStopsBeforeIt`, async () => {
    // Arrange
    const player = await createPlayer({ cars: [{ x: 0, y: -2, vx: 0, vy: 9 }], ...overrides });

    // Act
    player.advance(2);

    // Assert
    assert.ok(player.game.player.y > 0.2 && player.game.player.y <= 0.5, `${player.game.player.y}`);
  });

for (const [mode, hurts] of [['walk', true], ['roof', true], ['car', true], ['fly', false], ['boat', false], ['top', false]] as const)
  test(`Hurt_In${mode}Mode_${hurts ? 'TakesHealth' : 'IsIgnored'}`, async () => {
    // Arrange
    const player = await createPlayer({ mode });

    // Act
    const accepted = player.health.hurt(30, 'Тест');

    // Assert
    assert.equal(accepted, hurts);
    assert.equal(player.left(), hurts ? 70 : 100);
  });

for (const screen of ['mapon'])
  test(`Hurt_On${screen}Screen_IsIgnored`, async () => {
    // Arrange
    const player = await createPlayer();
    player.body.classList.add(screen);

    // Act
    player.health.hurt(30, 'Тест');

    // Assert
    assert.equal(player.left(), 100);
  });

test('Hurt_OnMapAmongOtherPlayers_TakesHealth', async () => {
  // Arrange
  const player = await createPlayer({}, { crowded: () => true });
  player.body.classList.add('mapon');

  // Act
  player.health.hurt(30, 'Тест');

  // Assert
  assert.equal(player.left(), 70);
});

test('Hurt_Strongly_ShakesViewAndSounds', async () => {
  // Arrange
  const player = await createPlayer();

  // Act
  player.health.hurt(45, 'Тест');

  // Assert
  assert.equal(player.game.player.shake, 0.5);
  assert.deepEqual(player.calls('SN.hit'), [['SN.hit', 'box', 0.75]]);
});

test('Hurt_Weakly_KeepsStrongerShakeAndMinimalSound', async () => {
  // Arrange
  const player = await createPlayer();
  player.game.player.shake = 0.4;

  // Act
  player.health.hurt(9, 'Тест');

  // Assert
  assert.equal(player.game.player.shake, 0.4);
  assert.deepEqual(player.calls('SN.hit'), [['SN.hit', 'box', 0.3]]);
});

test('Hurt_ToDeath_LimitsShakeAndSound', async () => {
  // Arrange
  const player = await createPlayer();

  // Act
  player.health.hurt(500, 'Тест');

  // Assert
  assert.equal(player.game.player.shake, 0.6);
  assert.deepEqual(player.calls('SN.hit'), [['SN.hit', 'box', 1]]);
});

test('Step_FiveSecondsAfterHurt_DoesNotHealYet', async () => {
  // Arrange
  const player = await createPlayer();
  player.health.hurt(60, 'Тест');

  // Act
  player.advance(4.95);

  // Assert
  assert.equal(player.left(), 40);
});

test('Step_SixSecondsAfterHurt_HealsAtTwentyTwoPerSecond', async () => {
  // Arrange
  const player = await createPlayer();
  player.health.hurt(60, 'Тест');

  // Act
  player.advance(6);

  // Assert
  near(player.left(), 62, 0.8);
});

test('Hurt_WhileHealing_StartsRestAgain', async () => {
  // Arrange
  const player = await createPlayer();
  player.health.hurt(60, 'Тест');
  player.advance(6);
  player.health.hurt(10, 'Тест');
  const left = player.left();

  // Act
  player.advance(4.9);

  // Assert
  assert.equal(player.left(), left);
});

test('Step_LongAfterHurt_HealsToFullOnly', async () => {
  // Arrange
  const player = await createPlayer();
  player.health.hurt(60, 'Тест');

  // Act
  player.advance(12);

  // Assert
  assert.equal(player.left(), 100);
});

test('Step_AfterPageWasHidden_HealsByShortStepOnly', async () => {
  // Arrange
  const player = await createPlayer();
  player.health.hurt(60, 'Тест');
  player.advance(5.1);
  const left = player.left();

  // Act
  player.clock.frame(60000);

  // Assert
  near(player.left(), left + 22 * 0.05);
});

test('Hurt_DeadPlayer_IsIgnored', async () => {
  // Arrange
  const player = await createPlayer();
  player.die();

  // Act
  const accepted = player.health.hurt(10, 'Другая причина');

  // Assert
  assert.equal(accepted, false);
  assert.equal(player.health.state.cause, 'Тест');
});

test('Step_UnderThreeSecondsAfterDeath_StaysDead', async () => {
  // Arrange
  const player = await createPlayer();
  player.die();

  // Act
  player.advance(2.9);

  // Assert
  assert.equal(player.left(), 0);
  assert.equal(player.body.classList.contains('dead'), true);
  assert.deepEqual(player.calls('tp'), []);
});

test('Step_ThreeSecondsAfterDeath_RevivesNearby', async () => {
  // Arrange
  const player = await createPlayer({ freeAt: (x: number, y: number) => [x + 3, y + 4] });
  Object.assign(player.game.player, { x: 10, y: 20, yaw: Math.PI / 2 });
  player.die();

  // Act
  player.advance(3.1);

  // Assert
  assert.equal(player.left(), 100);
  assert.equal(player.body.classList.contains('dead'), false);
  assert.deepEqual(player.calls('tp'), [['tp', 13, 24, 90]]);
  assert.deepEqual(player.calls('setMode'), []);
});

test('Step_NoFreePlaceNearby_RevivesWhereDied', async () => {
  // Arrange
  const player = await createPlayer({ freeAt: () => null });
  Object.assign(player.game.player, { x: 10, y: 20 });
  player.die();

  // Act
  player.advance(3.1);

  // Assert
  assert.deepEqual(player.calls('tp'), [['tp', 10, 20, 0]]);
});

for (const mode of ['car', 'roof'])
  test(`Step_DiedIn${mode}Mode_RevivesOnFoot`, async () => {
    // Arrange
    const player = await createPlayer({ mode });
    player.die();

    // Act
    player.advance(3.1);

    // Assert
    assert.deepEqual(player.calls('setMode'), [['setMode', 'walk']]);
    assert.equal(player.calls('tp').length, 1);
  });

test('Step_MapOpenedWhileDead_RevivesWithoutMovingPlayer', async () => {
  // Arrange
  const player = await createPlayer();
  player.die();
  player.body.classList.add('mapon');

  // Act
  player.advance(3.1);

  // Assert
  assert.equal(player.left(), 100);
  assert.deepEqual(player.calls('tp'), []);
});

for (const [seconds, left] of [[5.9, 100], [6.2, 90]] as const)
  test(`Hurt_${seconds}SecondsAfterDeath_Leaves${left}Health`, async () => {
    // Arrange
    const player = await createPlayer();
    player.die();
    player.advance(seconds);

    // Act
    player.health.hurt(10, 'Тест');

    // Assert
    assert.equal(player.left(), left);
  });

test('Step_Dead_ReleasesHeldKeys', async () => {
  // Arrange
  const player = await createPlayer({ keys: { KeyW: true, Space: true } });
  player.die();

  // Act
  player.advance(1 / 60);

  // Assert
  assert.deepEqual(player.game.keys, { KeyW: false, Space: false });
});

test('Step_Dead_ReleasesInputOnce', async () => {
  // Arrange
  const player = await createPlayer();
  let blurred = 0;
  addEventListener('blur', () => blurred++);
  player.die();

  // Act
  player.advance(2);

  // Assert
  assert.equal(blurred, 1);
});

const press = (type: 'keydown' | 'mousedown' | 'wheel' | 'pointerdown', props = {}) => {
  let heard = false;
  document.body.addEventListener(type, () => (heard = true), { once: true });
  const Kind = { keydown: KeyboardEvent, mousedown: MouseEvent, wheel: WheelEvent, pointerdown: PointerEvent }[type];
  const event = new Kind(type, { bubbles: true, cancelable: true, ...props });
  document.body.dispatchEvent(event);
  return { heard, prevented: event.defaultPrevented };
};

const BLOCKED = { heard: false, prevented: true };
const PASSED = { heard: true, prevented: false };

for (const [name, type, props] of [
  ['Key', 'keydown', { code: 'KeyW' }],
  ['MouseButton', 'mousedown', {}],
  ['Wheel', 'wheel', {}],
  ['Finger', 'pointerdown', { pointerType: 'touch' }],
] as const) {
  test(`${name}_DeadPlayer_IsBlocked`, async () => {
    // Arrange
    const player = await createPlayer();
    player.die();
    player.advance(1 / 60);

    // Act
    const result = press(type, props);

    // Assert
    assert.deepEqual(result, BLOCKED);
  });

  test(`${name}_AlivePlayer_Passes`, async () => {
    // Arrange
    await createPlayer();

    // Act
    const result = press(type, props);

    // Assert
    assert.deepEqual(result, PASSED);
  });
}

for (const [name, type, props] of [
  ['Escape', 'keydown', { code: 'Escape' }],
  ['CtrlShortcut', 'keydown', { code: 'KeyR', ctrlKey: true }],
  ['CommandShortcut', 'keydown', { code: 'KeyR', metaKey: true }],
  ['MousePointer', 'pointerdown', { pointerType: 'mouse' }],
] as const)
  test(`${name}_DeadPlayer_Passes`, async () => {
    // Arrange
    const player = await createPlayer();
    player.die();
    player.advance(1 / 60);

    // Act
    const result = press(type, props);

    // Assert
    assert.deepEqual(result, PASSED);
  });

const createView = () => ({ position: { y: 6.72 }, rotation: { z: 0.1 } });

test('Camera_AlivePlayer_KeepsView', async () => {
  // Arrange
  const player = await createPlayer();
  player.health.hurt(50, 'Тест');
  player.advance(1);
  const view = createView();

  // Act
  player.health.camera(view as unknown as Camera);

  // Assert
  assert.deepEqual(view, createView());
});

test('Camera_DeadPlayer_LiesOnGround', async () => {
  // Arrange
  const player = await createPlayer();
  player.game.player.g = 5;
  player.die();
  player.advance(2.5);
  const view = createView();

  // Act
  player.health.camera(view as unknown as Camera);

  // Assert
  near(view.position.y, 5.35, 0.001);
  near(view.rotation.z, 1.3, 0.001);
});

test('Camera_WhileFalling_MovesAsBefore', async () => {
  // Arrange
  const player = await createPlayer();
  player.die();
  const path = [];

  // Act
  for (let i = 0; i < 12; i++) {
    player.advance(0.05);
    const view = createView();
    player.health.camera(view as unknown as Camera);
    path.push([view.position.y, view.rotation.z]);
  }

  // Assert
  matchesGolden('player/falling-camera', path);
});

test('Camera_DeadInCar_KeepsView', async () => {
  // Arrange
  const player = await createPlayer({ mode: 'car' });
  player.die();
  player.advance(1);
  const view = createView();

  // Act
  player.health.camera(view as unknown as Camera);

  // Assert
  assert.deepEqual(view, createView());
});

test('Camera_AfterRevival_KeepsView', async () => {
  // Arrange
  const player = await createPlayer();
  player.die();
  player.advance(3.1);
  const view = createView();

  // Act
  player.health.camera(view as unknown as Camera);

  // Assert
  assert.deepEqual(view, createView());
});

const barState = ({ bar }: PlayerDouble) => ({ shown: bar.classList.contains('on'), low: bar.classList.contains('low'), value: bar.getAttribute('aria-valuenow') });

for (const [name, amount, expected] of [
  ['Unhurt', 0, { shown: false, low: false, value: '100' }],
  ['Wounded', 64, { shown: true, low: false, value: '36' }],
  ['BadlyWounded', 65, { shown: true, low: true, value: '35' }],
] as const)
  test(`Bar_${name}_ShowsHealthLeft`, async () => {
    // Arrange
    const player = await createPlayer();

    // Act
    player.health.hurt(amount, 'Тест');
    player.advance(1 / 60);

    // Assert
    assert.deepEqual(barState(player), expected);
  });

test('Bar_FullyHealed_Hides', async () => {
  // Arrange
  const player = await createPlayer();
  player.health.hurt(10, 'Тест');

  // Act
  player.advance(6);

  // Assert
  assert.equal(barState(player).shown, false);
});

const redness = () => Number(document.getElementById('wound')!.style.opacity);

test('Wound_AfterHurt_FlashesAndFadesToHealthLevel', async () => {
  // Arrange
  const player = await createPlayer();

  // Act
  player.health.hurt(40, 'Тест');
  player.advance(1 / 60);
  const flash = redness();
  player.advance(3);

  // Assert
  assert.ok(flash > 0.9, `${flash}`);
  near(redness(), 0.36, 0.001);
});

test('Death_Screen_NamesCause', async () => {
  // Arrange
  const player = await createPlayer();

  // Act
  player.health.hurt(100, 'Особая причина');
  player.advance(1 / 60);

  // Assert
  assert.ok(document.getElementById('death')!.textContent.includes('Особая причина'));
});

test('Struck_ServerDecides_LowersHealthDespiteShieldAndKills', async () => {
  const player = await createPlayer();
  player.health.struck(60, 'Тест');
  assert.equal(player.left(), 60);
  player.health.struck(0, 'Убил игрок Аня');
  player.advance(0.1);
  assert.ok(player.body.classList.contains('dead'));
  player.health.struck(50, 'Тест');
  assert.equal(player.left(), 0);
});

test('Hurt_OwnFall_IsReportedOutside', async () => {
  const told: unknown[] = [];
  const player = await createPlayer({}, { onHurt: (left) => told.push(left) });
  player.health.hurt(30, 'Тест');
  player.health.struck(10, 'Тест');
  assert.deepEqual(told, [70]);
});
