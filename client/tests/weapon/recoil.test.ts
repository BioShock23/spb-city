import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';

import { matchesGolden } from '../support/golden.ts';
import { loadRecoil } from '../support/subjects/recoil.ts';
import { createWorld } from '../support/world.ts';
import type { Recoil } from '../../src/weapon/recoil.ts';

let createRecoil: typeof import('../../src/weapon/recoil.ts').createRecoil;

beforeEach(async () => {
  createWorld();
  ({ createRecoil } = await loadRecoil());
});

const track = (recoil: Recoil, steps: number) => Array.from({ length: steps }, () => {
  recoil.step(1 / 60);
  return [recoil.shift(), recoil.turn(), recoil.view()];
});

for (const name of ['pistol', 'rifle', 'shotgun', 'beretta', 'mp9', 'apc9', 'scar', 'aa12', 'mrad', 'barrett', 'ak12', 'akm', 'vityaz', 'pp2000', 'saiga', 'svch'] as const)
  test(`Shot_${name}_MovesGunAsBefore`, () => {
    // Arrange
    const recoil = createRecoil(name);

    // Act
    recoil.shot();
    const path = track(recoil, 60);

    // Assert
    matchesGolden(`weapon/recoil-${name}`, path);
  });

test('Step_AfterShot_ReturnsToRest', () => {
  // Arrange
  const recoil = createRecoil('rifle');
  recoil.shot();

  // Act
  track(recoil, 300);

  // Assert
  assert.ok(Math.hypot(...recoil.shift(), ...recoil.turn()) < 1e-4);
});

const peaks = (recoil: Recoil, seconds = 0.5) => {
  const high = { shift: [0, 0, 0], turn: [0, 0, 0], view: [0, 0, 0], zoom: 0 };
  const stronger = (a: number, b: number) => (Math.abs(b) > Math.abs(a) ? b : a);
  for (let i = 0; i < seconds * 240; i++) {
    recoil.step(1 / 240);
    high.shift = high.shift.map((value, axis) => stronger(value, recoil.shift()[axis]));
    high.turn = high.turn.map((value, axis) => stronger(value, recoil.turn()[axis]));
    high.view = high.view.map((value, axis) => stronger(value, recoil.view().turn[axis]));
    high.zoom = stronger(high.zoom, recoil.view().zoom);
  }
  return high;
};
const near = (actual: number, expected: number) => assert.ok(Math.abs(actual - expected) < Math.abs(expected) * 0.1 + 1e-9, `${actual} != ${expected}`);
// Пружина с шагом 1/240 не дотягивает до заказанного размаха на 10-20 %
const reaches = (actual: number, expected: number) => assert.ok(actual / expected > 0.75 && actual / expected <= 1, `${actual} != ${expected}`);
const steadyRandom = () => (Math.random = () => 0.5);

test('Nudge_GunAndView_ReachesRequestedPeaks', () => {
  // Arrange
  const recoil = createRecoil('rifle');

  // Act
  recoil.nudge({ back: 0.02, pitch: -0.05, view: { roll: 0.004 } });
  const high = peaks(recoil);

  // Assert
  reaches(high.shift[2], 0.02);
  reaches(high.turn[0], -0.05);
  reaches(high.view[2], 0.004);
  assert.deepEqual([high.shift[0], high.shift[1], high.view[0]], [0, 0, 0]);
});

test('Nudge_WithoutView_LeavesCameraStill', () => {
  // Arrange
  const recoil = createRecoil('pistol');

  // Act
  recoil.nudge({ lift: 0.01 });
  const high = peaks(recoil);

  // Assert
  assert.deepEqual([...high.view, high.zoom], [0, 0, 0, 0]);
});

for (const [stage, back, pitch, roll] of [['pull', 0.02, 0.05, -0.1], ['push', -0.022, -0.035, 0.05]] as const)
  test(`Pump_${stage}_JerksGun`, () => {
    // Arrange
    const recoil = createRecoil('shotgun');

    // Act
    recoil.pump(stage);
    const high = peaks(recoil);

    // Assert
    reaches(high.shift[2], back);
    reaches(high.turn[0], pitch);
    reaches(high.turn[2], roll);
  });

// Значения back из профиля, первый выстрел после паузы умножается на first
for (const [name, reach] of [['pistol', 0.03], ['rifle', 0.0459], ['shotgun', 0.085]] as const)
  test(`Shot_${name}AfterPause_KicksWithFirstShotStrength`, () => {
    // Arrange
    steadyRandom();
    const recoil = createRecoil(name);

    // Act
    recoil.shot();
    const high = peaks(recoil);

    // Assert
    reaches(high.shift[2], reach);
  });

for (const [name, ratio] of [['pistol', 0.85], ['rifle', 0.8 / 1.35], ['shotgun', 1]] as const)
  for (const [kind, pause, expected] of [['InBurst', 0.27, ratio], ['AfterPause', 0.29, 1]] as const)
    test(`Shot_${name}Second${kind}_HasExpectedStrength`, () => {
      // Arrange
      steadyRandom();
      const [fresh, repeated, silent] = [createRecoil(name), createRecoil(name), createRecoil(name)];
      repeated.shot();
      silent.shot();
      peaks(repeated, pause);
      peaks(silent, pause);

      // Act
      repeated.shot();
      fresh.shot();
      for (const recoil of [repeated, silent, fresh]) recoil.step(1 / 60);

      // Assert
      near((repeated.shift()[2] - silent.shift()[2]) / fresh.shift()[2], expected);
    });

test('Shot_Series_MovesGunAsBefore', () => {
  // Arrange
  const recoil = createRecoil('rifle');
  const path: unknown[] = [];
  const record = (steps: number) => {
    for (let i = 0; i < steps; i++) {
      recoil.step(1 / 60);
      path.push([recoil.shift(), recoil.turn(), recoil.view()]);
    }
  };

  // Act
  for (let i = 0; i < 8; i++) {
    recoil.shot();
    record(5);
  }
  record(20);
  recoil.shot();
  record(10);

  // Assert
  matchesGolden('weapon/recoil-series', path);
});

test('Shot_Twice_SwaysToOtherSide', () => {
  // Arrange
  steadyRandom();
  const recoil = createRecoil('pistol');

  // Act
  recoil.shot();
  const first = peaks(recoil, 2).shift[0];
  recoil.shot();
  const second = peaks(recoil, 2).shift[0];

  // Assert
  assert.ok(first < 0 && second > 0);
});

test('Pivot_EachWeapon_IsItsOwnGrip', () => {
  // Arrange
  const names = ['pistol', 'rifle', 'shotgun'] as const;

  // Act
  const pivots = names.map((name) => createRecoil(name).pivot);

  // Assert
  assert.deepEqual(pivots, [[0, -0.1, 0.13], [0, -0.02, 0.27], [0, -0.05, 0.3]]);
});
