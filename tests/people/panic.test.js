import assert from 'node:assert/strict';
import { test } from 'node:test';

import { createMan, createStreet } from '../support/life-street.js';

const SHOT = [0, 0, 0];

for (const [y, runs] of [[29.9, true], [30.1, false]])
  test(`Panic_ManAt${y}Metres_${runs ? 'Runs' : 'KeepsWalking'}`, async () => {
    // Arrange
    const man = createMan({ y });
    const { people } = await createStreet({ men: [man] });

    // Act
    people.panic(SHOT);

    // Assert
    assert.equal(man.pk.wk, runs ? 'run' : 'walk');
    assert.equal(man.v0 >= 3.36 && man.v0 <= 5.04, runs);
    assert.equal(man.act?.c, runs ? 'fear' : undefined);
  });

test('Hit_Man_ScaresNeighbours', async () => {
  // Arrange
  const [victim, witness] = [createMan(), createMan({ x: 5 })];
  const street = await createStreet({ men: [victim, witness] });

  // Act
  street.shootDown(victim);

  // Assert
  assert.equal(witness.pk.wk, 'run');
  assert.equal(victim.pk.wk, 'walk');
});

for (const [name, props, dir] of [['TowardDanger', { yaw: Math.PI }, -1], ['AwayFromDanger', { yaw: 0 }, 1]])
  test(`Panic_ManWalking${name}_${dir < 0 ? 'TurnsBack' : 'KeepsDirection'}`, async () => {
    // Arrange
    const man = createMan(props);
    const { people } = await createStreet({ men: [man] });

    // Act
    people.panic(SHOT);

    // Assert
    assert.equal(man.dir, dir);
  });

test('Panic_Stroller_GetsTargetAwayFromDanger', async () => {
  // Arrange
  const man = createMan({ x: 6, y: 8, r: undefined, tx: 0, ty_: 0, no: 5 });
  const { people } = await createStreet({ men: [man] });

  // Act
  people.panic(SHOT);

  // Assert
  assert.deepEqual([man.tx, man.ty_, man.no], [21, 28, 0]);
});

for (const [name, props] of [['Sitting', { sit: true }], ['Standing', { r: undefined }], ['Companion', { ld: {} }]])
  test(`Panic_${name}Man_StaysCalm`, async () => {
    // Arrange
    const man = createMan(props);
    const { people } = await createStreet({ men: [man] });

    // Act
    people.panic(SHOT);

    // Assert
    assert.deepEqual([man.v0, man.pk.wk], [1.2, 'walk']);
  });

test('Panic_Child_RunsToo', async () => {
  // Arrange
  const child = createMan({ kid: true });
  const { people } = await createStreet({ men: [child] });

  // Act
  people.panic(SHOT);

  // Assert
  assert.equal(child.pk.wk, 'run');
});

test('Panic_ManWithBusyHands_RunsWithOwnGait', async () => {
  // Arrange
  const man = createMan({ pk: { h: 1, wk: 'umbrella', busy: true } });
  const { people } = await createStreet({ men: [man] });

  // Act
  people.panic(SHOT);

  // Assert
  assert.equal(man.pk.wk, 'umbrella');
  assert.ok(man.v0 > 3);
});

test('Panic_LyingMan_DoesNotRun', async () => {
  // Arrange
  const man = createMan();
  const street = await createStreet({ men: [man] });
  street.shootDown(man);

  // Act
  street.people.panic(SHOT);

  // Assert
  assert.deepEqual([man.v0, man.act.e], [1.2, Infinity]);
});

for (const [seconds, gait] of [[8.3, 'run'], [15.7, 'walk']])
  test(`Step_${seconds}SecondsAfterPanic_Man${gait === 'run' ? 'StillRuns' : 'WalksAsBefore'}`, async () => {
    // Arrange
    const man = createMan();
    const street = await createStreet({ men: [man] });
    street.people.panic(SHOT);

    // Act
    street.advance(seconds, 0.1);

    // Assert
    assert.equal(man.pk.wk, gait);
    assert.equal(man.v0 === 1.2, gait === 'walk');
  });

test('Panic_Twice_RestoresOriginalPace', async () => {
  // Arrange
  const man = createMan();
  const street = await createStreet({ men: [man] });
  street.people.panic(SHOT);
  street.advance(5);

  // Act
  street.people.panic(SHOT);
  street.advance(8.3);
  const during = man.pk.wk;
  street.advance(7.5);

  // Assert
  assert.equal(during, 'run');
  assert.deepEqual([man.v0, man.pk.wk], [1.2, 'walk']);
});

test('Step_GameClockRewound_EndsPanic', async () => {
  // Arrange
  const man = createMan();
  const street = await createStreet({ men: [man] });
  street.people.panic(SHOT);

  // Act
  street.game.G.uTime.value = 0;
  street.people.step();

  // Assert
  assert.equal(man.pk.wk, 'walk');
});

test('Panic_ManWaiting_StopsWaiting', async () => {
  // Arrange
  const man = createMan({ wt: 7 });
  const { people } = await createStreet({ men: [man] });

  // Act
  people.panic(SHOT);

  // Assert
  assert.equal(man.wt, 0);
});

test('Hit_RunningMan_GetsOwnPaceBack', async () => {
  // Arrange
  const man = createMan();
  const street = await createStreet({ men: [man] });
  street.people.panic(SHOT);

  // Act
  street.shootDown(man);

  // Assert
  assert.deepEqual([man.v0, man.pk.wk], [1.2, 'walk']);
});
