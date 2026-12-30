import assert from 'node:assert/strict';
import { test } from 'node:test';

import { createMan, createStreet } from '../support/life-street.ts';

const SHOT = [0, 0, 0];

for (const [y, runs] of [[29.9, true], [30.1, false]] as const)
  test(`Panic_ManAt${y}Metres_${runs ? 'Runs' : 'KeepsWalking'}`, async () => {
    // Arrange
    const man = createMan({ y });
    const { people } = await createStreet({ people: [man] });

    // Act
    people.panic(SHOT);

    // Assert
    assert.equal(man.appearance!.walkClip, runs ? 'run' : 'walk');
    assert.equal(man.walkSpeed >= 3.36 && man.walkSpeed <= 5.04, runs);
    assert.equal(man.act?.clip, runs ? 'fear' : undefined);
  });

test('Hit_Man_ScaresNeighbours', async () => {
  // Arrange
  const [victim, witness] = [createMan(), createMan({ x: 5 })];
  const street = await createStreet({ people: [victim, witness] });

  // Act
  street.shootDown(victim);

  // Assert
  assert.equal(witness.appearance!.walkClip, 'run');
  assert.equal(victim.appearance!.walkClip, 'walk');
});

for (const [name, props, dir] of [['TowardDanger', { yaw: Math.PI }, -1], ['AwayFromDanger', { yaw: 0 }, 1]] as const)
  test(`Panic_ManWalking${name}_${dir < 0 ? 'TurnsBack' : 'KeepsDirection'}`, async () => {
    // Arrange
    const man = createMan(props);
    const { people } = await createStreet({ people: [man] });

    // Act
    people.panic(SHOT);

    // Assert
    assert.equal(man.dir, dir);
  });

test('Panic_Stroller_GetsTargetAwayFromDanger', async () => {
  // Arrange
  const man = createMan({ x: 6, y: 8, r: undefined, targetX: 0, targetY: 0, no: 5 });
  const { people } = await createStreet({ people: [man] });

  // Act
  people.panic(SHOT);

  // Assert
  assert.deepEqual([man.targetX, man.targetY, man.no], [21, 28, 0]);
});

for (const [name, props] of [['Sitting', { sit: true }], ['Standing', { r: undefined }], ['Companion', { leader: {} }]] as const)
  test(`Panic_${name}Man_StaysCalm`, async () => {
    // Arrange
    const man = createMan(props);
    const { people } = await createStreet({ people: [man] });

    // Act
    people.panic(SHOT);

    // Assert
    assert.deepEqual([man.walkSpeed, man.appearance!.walkClip], [1.2, 'walk']);
  });

test('Panic_Child_RunsToo', async () => {
  // Arrange
  const child = createMan({ kid: true });
  const { people } = await createStreet({ people: [child] });

  // Act
  people.panic(SHOT);

  // Assert
  assert.equal(child.appearance!.walkClip, 'run');
});

test('Panic_ManWithBusyHands_RunsWithOwnGait', async () => {
  // Arrange
  const man = createMan({ appearance: { h: 1, walkClip: 'umbrella', busy: true } });
  const { people } = await createStreet({ people: [man] });

  // Act
  people.panic(SHOT);

  // Assert
  assert.equal(man.appearance!.walkClip, 'umbrella');
  assert.ok(man.walkSpeed > 3);
});

test('Panic_LyingMan_DoesNotRun', async () => {
  // Arrange
  const man = createMan();
  const street = await createStreet({ people: [man] });
  street.shootDown(man);

  // Act
  street.people.panic(SHOT);

  // Assert
  assert.deepEqual([man.walkSpeed, man.act!.endsAt], [1.2, Infinity]);
});

for (const [seconds, gait] of [[8.3, 'run'], [15.7, 'walk']] as const)
  test(`Step_${seconds}SecondsAfterPanic_Man${gait === 'run' ? 'StillRuns' : 'WalksAsBefore'}`, async () => {
    // Arrange
    const man = createMan();
    const street = await createStreet({ people: [man] });
    street.people.panic(SHOT);

    // Act
    street.advance(seconds, 0.1);

    // Assert
    assert.equal(man.appearance!.walkClip, gait);
    assert.equal(man.walkSpeed === 1.2, gait === 'walk');
  });

test('Panic_Twice_RestoresOriginalPace', async () => {
  // Arrange
  const man = createMan();
  const street = await createStreet({ people: [man] });
  street.people.panic(SHOT);
  street.advance(5);

  // Act
  street.people.panic(SHOT);
  street.advance(8.3);
  const during = man.appearance!.walkClip;
  street.advance(7.5);

  // Assert
  assert.equal(during, 'run');
  assert.deepEqual([man.walkSpeed, man.appearance!.walkClip], [1.2, 'walk']);
});

test('Step_GameClockRewound_EndsPanic', async () => {
  // Arrange
  const man = createMan();
  const street = await createStreet({ people: [man] });
  street.people.panic(SHOT);

  // Act
  street.game.sharedUniforms.uTime.value = 0;
  street.people.step();

  // Assert
  assert.equal(man.appearance!.walkClip, 'walk');
});

test('Panic_ManWaiting_StopsWaiting', async () => {
  // Arrange
  const man = createMan({ waitTime: 7 });
  const { people } = await createStreet({ people: [man] });

  // Act
  people.panic(SHOT);

  // Assert
  assert.equal(man.waitTime, 0);
});

test('Hit_RunningMan_GetsOwnPaceBack', async () => {
  // Arrange
  const man = createMan();
  const street = await createStreet({ people: [man] });
  street.people.panic(SHOT);

  // Act
  street.shootDown(man);

  // Assert
  assert.deepEqual([man.walkSpeed, man.appearance!.walkClip], [1.2, 'walk']);
});
