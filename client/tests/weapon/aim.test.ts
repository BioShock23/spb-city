import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';

import { matchesGolden } from '../support/golden.ts';
import { loadAim } from '../support/subjects/aim.ts';
import { createWorld } from '../support/world.ts';

type Aim = typeof import('../../src/weapon/aim.ts');

let VIEWS: Aim['VIEWS'], WALK: number, createAim: Aim['createAim'], eyePlace: Aim['eyePlace'], reticleAt: Aim['reticleAt'], mix: Aim['mix'];

beforeEach(async () => {
  createWorld();
  ({ VIEWS, WALK, createAim, eyePlace, reticleAt, mix } = await loadAim());
});

const near = (actual: number[], expected: number[]) => actual.forEach((value: number, i: number) => assert.ok(Math.abs(value - expected[i]) < 1e-9, `${actual} != ${expected}`));
const sights = { window: [0.01, 0.02] };

test('Views_AllWeapons_KeepTuning', () => {
  // Arrange
  const tuning = { VIEWS, WALK };

  // Act
  const names = Object.keys(tuning.VIEWS);

  // Assert
  assert.deepEqual(names, ['pistol', 'rifle', 'shotgun', 'beretta', 'mp9', 'apc9', 'scar', 'aa12', 'mrad', 'barrett', 'ak12', 'akm', 'vityaz', 'pp2000', 'saiga', 'svch']);
  matchesGolden('weapon/aim-views', tuning);
});

test('Step_AimWanted_RaisesSmoothlyOverViewTime', () => {
  // Arrange
  const aim = createAim();
  const values = [];

  // Act
  for (let i = 0; i < 5; i++) {
    aim.step({ time: 0.2 }, true, 0.05);
    values.push(aim.value);
  }

  // Assert
  near(values, [0.15625, 0.5, 0.84375, 1, 1]);
});

test('Step_AimReleased_LowersToZeroAndStays', () => {
  // Arrange
  const aim = createAim();
  aim.step({ time: 0.2 }, true, 1);

  // Act
  aim.step({ time: 0.2 }, false, 0.05);
  const lowering = aim.value;
  aim.step({ time: 0.2 }, false, 1);

  // Assert
  near([lowering, aim.value], [0.84375, 0]);
});

test('Step_ReturnValue_IsRawProgress', () => {
  // Arrange
  const aim = createAim();

  // Act
  const progress = aim.step({ time: 0.2 }, true, 0.05);

  // Assert
  near([progress], [0.25]);
});

test('Reset_WhileAiming_DropsToZero', () => {
  // Arrange
  const aim = createAim();
  aim.step({ time: 0.2 }, true, 1);

  // Act
  aim.reset();

  // Assert
  assert.equal(aim.value, 0);
});

test('EyePlace_Sight_PutsSightInFrontOfEye', () => {
  // Arrange
  const view = { sight: [0.01, 0.08, 0.02], distance: 0.15 };

  // Act
  const place = eyePlace(view);

  // Assert
  near(place, [-0.01, -0.08, -0.17]);
});

test('Mix_Halfway_BlendsEveryAxis', () => {
  // Arrange
  const [from, to] = [[0, 2, -4], [1, 4, 4]];

  // Act
  const mixed = mix(from, to, 0.5);

  // Assert
  near(mixed, [0.5, 3, 0]);
});

test('ReticleAt_BarrelTurnedAway_HidesReticle', () => {
  // Arrange
  const center = [0, 0, -0.15];

  // Act
  const at = reticleAt(sights, center, [0.9, 0, -0.49], 1);

  // Assert
  assert.equal(at, null);
});

test('ReticleAt_BarrelAtLimitAngle_ShowsReticle', () => {
  // Arrange
  const center = [0, 0, -0.15];

  // Act
  const at = reticleAt(sights, center, [0.86, 0, -0.5], 1);

  // Assert
  near(at!, [0.01, 0, -0.15]);
});

test('ReticleAt_NotAiming_StaysInSightCenter', () => {
  // Arrange
  const center = [0.02, 0.03, -0.15];

  // Act
  const at = reticleAt(sights, center, [0, 0, -1], 0);

  // Assert
  near(at!, center);
});

test('ReticleAt_SmallMisalignment_DriftsTowardsTarget', () => {
  // Arrange
  const center = [0.004, -0.006, -0.2];

  // Act
  const at = reticleAt(sights, center, [0, 0, -1], 0.5);

  // Assert
  near(at!, [0.002, -0.003, -0.2]);
});

test('ReticleAt_LargeMisalignment_StaysInsideSightWindow', () => {
  // Arrange
  const center = [0.5, -0.5, -0.2];

  // Act
  const at = reticleAt(sights, center, [0, 0, -1], 1);

  // Assert
  near(at!, [0.49, -0.48, -0.2]);
});
