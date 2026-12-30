import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';

import { matchesGolden } from '../support/golden.ts';
import { loadReload } from '../support/subjects/reload.ts';
import { createWorld } from '../support/world.ts';
import type { Plan, Reload } from '../../src/weapon/reload/plan.ts';

type How = Parameters<Reload>[0];

let reloads: typeof import('../../src/weapon/reload.ts');

beforeEach(async () => {
  createWorld();
  reloads = await loadReload();
});

const PLANS = [
  ['pistol', 'Tactical', { dry: false }, 1.35],
  ['pistol', 'Dry', { dry: true }, 1.7],
  ['rifle', 'Tactical', { dry: false }, 1.95],
  ['rifle', 'Dry', { dry: true }, 2.4],
  ['shotgun', 'OneShell', { dry: false, count: 1 }, 1.11],
  ['shotgun', 'ThreeShells', { dry: false, count: 3 }, 2.15],
  ['shotgun', 'Dry', { dry: true, count: 7 }, 4.63],
] as [name: 'pistol' | 'rifle' | 'shotgun', kind: string, options: How, duration: number][];
const near = (actual: number, expected: number) => assert.ok(Math.abs(actual - expected) < 1e-9, `${actual} != ${expected}`);
const soundsOf = ({ steps }: Plan) => steps.map(({ sound }) => sound).filter(Boolean);
const magazineAt = (plan: Plan, times: number[]) => times.map((time) => plan.pose(time).magazine);

for (const [name, kind, options, duration] of PLANS) {
  test(`Reload_${name}${kind}_LastsAsExpected`, () => {
    // Arrange
    const reload = reloads[name];

    // Act
    const plan = reload(options);

    // Assert
    near(plan.duration, duration);
    assert.ok(plan.steps.every(({ at }, i: number) => at < plan.duration && (i === 0 || at >= plan.steps[i - 1].at)));
  });

  test(`Reload_${name}${kind}_StepsAsBefore`, () => {
    // Arrange
    const reload = reloads[name];

    // Act
    const plan = reload(options);

    // Assert
    matchesGolden(`weapon/reload-${name}-${kind}-steps`, plan.steps);
  });

  test(`Pose_${name}${kind}_AnimatesAsBefore`, () => {
    // Arrange
    const plan = reloads[name](options as How);

    // Act
    const frames = Array.from({ length: Math.ceil(plan.duration * 20) + 1 }, (_, i) => plan.pose(i / 20));

    // Assert
    matchesGolden(`weapon/reload-${name}-${kind}-pose`, frames);
  });

  test(`Pose_${name}${kind}_GunStartsAndEndsAtRest`, () => {
    // Arrange
    const plan = reloads[name](options as How);

    // Act
    const ends = [-1, 0, plan.duration, plan.duration + 1].map((time) => plan.pose(time).gun);

    // Assert
    for (const { shift, turn } of ends) assert.ok([...shift, ...turn].every((value) => Math.abs(value) < 1e-9));
  });
}

test('Reload_RifleTactical_LoadsOnceWithoutBolt', () => {
  // Arrange
  const options = { dry: false };

  // Act
  const plan = reloads.rifle(options as How);

  // Assert
  assert.deepEqual(soundsOf(plan), ['magazineOut', 'magazineIn']);
  assert.equal(plan.steps.filter(({ load }) => load).length, 1);
  assert.ok(!plan.steps.some(({ unlock }) => unlock));
});

for (const name of ['pistol', 'rifle'] as const)
  test(`Reload_${name}Dry_ReleasesBoltAndFlingsMagazine`, () => {
    // Arrange
    const options = { dry: true };

    // Act
    const dry = reloads[name](options as How);
    const tactical = reloads[name]({ dry: false } as How);

    // Assert
    assert.deepEqual(soundsOf(dry), ['magazineOut', 'magazineIn', 'bolt']);
    assert.equal(dry.steps.at(-1)!.unlock, true);
    assert.ok(Math.abs(dry.steps[0].drop!.velocity[0]) > Math.abs(tactical.steps[0].drop!.velocity[0]));
  });

test('Reload_ShotgunThreeShells_LoadsOneByOneWithoutPump', () => {
  // Arrange
  const options = { dry: false, count: 3 };

  // Act
  const plan = reloads.shotgun(options);

  // Assert
  assert.deepEqual(soundsOf(plan), ['shell', 'shell', 'shell']);
  assert.equal(plan.steps.filter(({ load }) => load).length, 3);
  assert.ok(!plan.steps.some(({ pump }) => pump));
});

test('Reload_ShotgunDry_PumpsAfterLastShell', () => {
  // Arrange
  const options = { dry: true, count: 2 };

  // Act
  const plan = reloads.shotgun(options);

  // Assert
  assert.deepEqual(soundsOf(plan), ['shell', 'shell', 'pump']);
  assert.equal(plan.steps.at(-1)!.pump, true);
});

test('Pose_RifleTactical_MagazineLeavesAndReturns', () => {
  // Arrange
  const plan = reloads.rifle({ dry: false } as How);

  // Act
  const states = magazineAt(plan, [0.45, 0.46, 0.59, 0.6, 1.23, 1.24]);

  // Assert
  assert.deepEqual(states, ['fitted', 'none', 'none', 'held', 'held', 'fitted']);
});

test('Pose_PistolTactical_MagazineLeavesAndReturns', () => {
  // Arrange
  const plan = reloads.pistol({ dry: false } as How);

  // Act
  const states = magazineAt(plan, [0.26, 0.27, 0.44, 0.45, 0.94, 0.95]);

  // Assert
  assert.deepEqual(states, ['fitted', 'none', 'none', 'held', 'held', 'fitted']);
});

test('Pose_ShotgunShells_ShellShownOnlyWhileCarried', () => {
  // Arrange
  const plan = reloads.shotgun({ dry: false, count: 2 });

  // Act
  const states = magazineAt(plan, [0.28, 0.3, 0.67, 0.68, 0.8, 0.82, 1.19, 1.2]);

  // Assert
  assert.deepEqual(states, ['none', 'held', 'held', 'none', 'none', 'held', 'held', 'none']);
});

test('Pose_HandWaitingAtPouch_DoesNotOvershoot', () => {
  // Arrange
  const plan = reloads.rifle({ dry: false } as How);

  // Act
  const hands = [0.45, 0.57, 0.7].map((time) => plan.pose(time).hand);

  // Assert
  for (const { shift } of hands) shift.forEach((value: number, i: number) => near(value, [-0.1, -0.5, 0.15][i]));
});

test('Pose_RifleHandAtGrab_MatchesExportedGrab', () => {
  // Arrange
  const plan = reloads.rifle({ dry: false } as How);

  // Act
  const { shift } = plan.pose(1.2).hand;

  // Assert
  assert.deepEqual(shift, reloads.RIFLE_GRAB);
});

test('PumpTime_Exported_IsPumpCycleLength', () => {
  // Arrange
  const pumped = reloads.shotgun({ dry: true, count: 1 });

  // Act
  const extra = pumped.duration - reloads.shotgun({ dry: false, count: 1 }).duration;

  // Assert
  assert.equal(reloads.PUMP_TIME, 0.45);
  near(extra, reloads.PUMP_TIME + 0.2 - 0.25);
});

test('Reload_CalledTwice_GivesIndependentSteps', () => {
  // Arrange
  const first = reloads.rifle({ dry: false } as How);
  const count = first.steps.length;

  // Act
  first.steps.shift();

  // Assert
  assert.equal(reloads.rifle({ dry: false } as How).steps.length, count);
});
