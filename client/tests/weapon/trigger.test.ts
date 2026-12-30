import assert from 'node:assert/strict';
import { test } from 'node:test';

import { WEAPONS } from '../../src/weapon/catalog.ts';
import { canReload, moveRounds, restock } from '../../src/weapon/magazine.ts';
import { beginReload, createTrigger, pull, release, step, take } from '../../src/weapon/trigger.ts';
import type { WeaponName } from '../../src/weapon/catalog.ts';
import type { TriggerEvent } from '../../src/weapon/trigger.ts';

const FRAME = 1 / 60;

const holding = (name: WeaponName, store = {}) => {
  const weapon = WEAPONS[name];
  const rounds = { loaded: weapon.capacity, reserve: weapon.reserve, ...store };
  const state = createTrigger();
  take(state, name, weapon, rounds);
  state.cooldown = 0;
  const run = (seconds: number, ready = true) =>
    Array.from({ length: Math.round(seconds / FRAME) }, () => step(state, weapon, rounds, FRAME, ready)).flat();
  return { state, weapon, rounds, run, pull: () => pull(state, weapon, rounds) };
};
const names = (events: TriggerEvent[]) => events.map(({ type, step: sound, stage }) => [type, sound ?? stage].filter(Boolean).join(' '));

for (const [name, shots] of [['pistol', 1], ['shotgun', 1], ['rifle', 12]] as const)
  test(`Step_${name}HeldForSecond_Shoots${shots}Times`, () => {
    // Arrange
    const gun = holding(name);
    gun.pull();

    // Act
    const events = gun.run(1);

    // Assert
    assert.equal(names(events).filter((event: string) => event === 'shot').length, shots);
  });

test('Step_RifleOnSlowAndFastScreens_ShootsAtTheSamePace', () => {
  // Arrange
  const shotsAt = (rate: number) => {
    const [state, rounds] = [createTrigger(), { loaded: 100, reserve: 0 }];
    take(state, 'rifle', WEAPONS.rifle, rounds);
    Object.assign(state, { cooldown: 0, trigger: true });
    for (let i = 0; i < rate * 3; i++) step(state, WEAPONS.rifle, rounds, 1 / rate, true);
    return 100 - rounds.loaded;
  };

  // Act
  const counts = [30, 60, 144].map(shotsAt);

  // Assert
  assert.ok(Math.max(...counts) - Math.min(...counts) <= 1, `${counts}`);
});

test('Step_ShotgunShot_PumpsAndThrowsCaseInOrder', () => {
  // Arrange
  const gun = holding('shotgun');
  gun.pull();

  // Act
  const events = gun.run(1);

  // Assert
  assert.deepEqual(names(events), ['shot', 'sound pump', 'pump pull', 'eject', 'pump push']);
});

test('Release_WeaponNotReadyYet_ShootsOnceWhenReady', () => {
  // Arrange
  const gun = holding('rifle');
  gun.pull();
  release(gun.state, gun.weapon, false);

  // Act
  const lowered = gun.run(0.5, false);
  const raised = gun.run(0.5);

  // Assert
  assert.deepEqual([names(lowered), names(raised)], [[], ['shot']]);
});

test('Release_RifleReadyBeforeFrame_LosesShot', () => {
  // Arrange
  const gun = holding('rifle');
  gun.pull();
  release(gun.state, gun.weapon, true);

  // Act
  const events = gun.run(0.5);

  // Assert
  assert.deepEqual(events, []);
});

for (const [reserve, expected] of [[0, ['sound dry']], [5, ['sound dry', 'reload']]] as const)
  test(`Pull_EmptyWithReserve${reserve}_Gives${expected.length}Events`, () => {
    // Arrange
    const gun = holding('pistol', { loaded: 0, reserve });

    // Act
    const events = gun.pull();

    // Assert
    assert.deepEqual([names(events), gun.state.trigger], [expected, false]);
  });

test('Pull_DuringShotgunReloadFromEmpty_PumpsFirst', () => {
  // Arrange
  const gun = holding('shotgun', { loaded: 0 });
  beginReload(gun.state, gun.weapon, gun.rounds);
  gun.run(0.8);

  // Act
  const events = gun.pull();

  // Assert
  assert.deepEqual([names(events), gun.state.reload, gun.state.trigger, gun.state.cooldown], [['sound pump'], null, true, 0.45]);
});

for (const [store, expected] of [
  [{ loaded: 4, reserve: 60 }, { loaded: 15, reserve: 49 }], [{ loaded: 4, reserve: 6 }, { loaded: 10, reserve: 0 }], [{ loaded: 15, reserve: 6 }, { loaded: 15, reserve: 6 }],
] as const)
  test(`MoveRounds_${store.loaded}LoadedAnd${store.reserve}InReserve_Loads${expected.loaded}`, () => {
    // Arrange
    // Act
    const moved = moveRounds(store, 15, 15);

    // Assert
    assert.deepEqual(moved, expected);
  });

for (const [loaded, reserve, allowed] of [[5, 5, true], [15, 5, false], [5, 0, false]] as const)
  test(`CanReload_${loaded}LoadedAnd${reserve}InReserve_Is${allowed}`, () => {
    // Arrange
    // Act
    const answer = canReload({ loaded, reserve }, 15);

    // Assert
    assert.equal(answer, allowed);
  });

test('Restock_AlmostFull_StopsAtLimit', () => {
  // Arrange
  // Act
  const reserves = [10, 50].map((reserve) => restock(reserve, WEAPONS.pistol));

  // Assert
  assert.deepEqual(reserves, [40, 60]);
});
