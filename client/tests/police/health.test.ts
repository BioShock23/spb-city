import assert from 'node:assert/strict';
import { test } from 'node:test';

import { createPoliceStand } from '../support/police-stand.ts';
import type { Man } from '../../src/people/targets.ts';

const meetCop = async () => {
  const stand = await createPoliceStand() as Awaited<ReturnType<typeof createPoliceStand>> & { fell: object[] };
  stand.fell = [];
  stand.town.people.fell = (man) => {
    stand.fell.push(man);
    stand.town.people.fallen.set(man, { buried: false });
  };
  stand.wantedLevel(1);
  stand.runUntil(() => stand.alive().length > 0);
  const [cop] = stand.alive();
  return { ...stand, cop, shoot: (damage: number) => stand.town.people.tough.get(stand.figure(cop))!(damage) };
};

test('Wound_BelowHealth_CopStandsAndLosesAim', async () => {
  // Arrange
  const { cop, shoot } = await meetCop();
  cop.ready = 2;

  // Act
  const survived = shoot(26);

  // Assert
  assert.deepEqual([survived, cop.health], [true, 74]);
  assert.ok(cop.ready < 0.8);
});

test('Wound_FourPistolBullets_CopDies', async () => {
  // Arrange
  const { shoot } = await meetCop();

  // Act
  const survived = [26, 26, 26, 26].map(shoot);

  // Assert
  assert.deepEqual(survived, [true, true, true, false]);
});

test('Wound_ByOtherPlayer_FallsWhenHealthEnds', async () => {
  // Arrange
  const { cop, police, fell, figure } = await meetCop();
  const from = { x: cop.x, y: cop.y - 10 };

  // Act
  police.wound(cop.number, 60, from);
  const standing = fell.length;
  police.wound(cop.number, 60, from);
  police.wound(cop.number, 60, from);

  // Assert
  assert.deepEqual([standing, fell], [0, [figure(cop)]]);
});

test('Witness_CopWounded_GivesOneStarAndKilledTwo', async () => {
  // Arrange
  const { cop, figure, police } = await meetCop();
  const men = new Set([figure(cop)]) as unknown as Set<Man>;

  // Act
  police.witness(men, men);
  const wounded = police.state.level;
  police.witness(men, new Set());

  // Assert
  assert.deepEqual([wounded, police.state.level], [1, 2]);
});

test('Report_AliveAndFallenCop_TellsPlaceAndHealth', async () => {
  // Arrange
  const { cop, police, kill, run } = await meetCop();
  const [before] = police.report();

  // Act
  kill(cop);
  run(0.1);
  const after = police.report().find(({ number }) => number === cop.number);

  // Assert
  assert.deepEqual([before.number, before.health, before.mode], [cop.slot + 1, 100, 'walk']);
  assert.equal(after!.health, 0);
});
