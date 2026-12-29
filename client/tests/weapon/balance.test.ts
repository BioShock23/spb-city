// @ts-nocheck
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { timeToKill } from '../support/duel.ts';

const HOPELESS = 5;
const SIDEARMS = ['pistol', 'beretta'];
const SUBMACHINE = ['mp9', 'apc9'];
const RIFLES = ['rifle', 'scar'];
const SNIPERS = ['mrad', 'barrett'];
const best = (names: string[], distance: number) => Math.min(...names.map((name: string) => timeToKill(name, distance)));
const worst = (names: string[], distance: number) => Math.max(...names.map((name: string) => timeToKill(name, distance)));

test('Duel_Close_SubmachineGunsBeatRiflesAndRiflesBeatSidearms', () => {
  // Arrange
  const distance = 10;

  // Act
  const [submachine, rifles, sidearms] = [SUBMACHINE, RIFLES, SIDEARMS].map((names) => best(names, distance));

  // Assert
  assert.ok(submachine < rifles && rifles < sidearms, `${[submachine, rifles, sidearms]}`);
});

test('Duel_Across50Meters_RifleWinsAndSidearmsAreHopeless', () => {
  // Arrange
  const distance = 50;

  // Act
  const [rifles, submachine, sidearms] = [worst(RIFLES, distance), best(SUBMACHINE, distance), best(SIDEARMS, distance)];

  // Assert
  assert.ok(rifles < 0.7 && rifles < submachine && sidearms > rifles * 5, `${[rifles, submachine, sidearms]}`);
});

test('Duel_Across100Meters_HeavyRifleBeatsLightAndOnlySnipersAreQuick', () => {
  // Arrange
  const distance = 100;

  // Act
  const [heavy, light, snipers] = [timeToKill('scar', distance), timeToKill('rifle', distance), worst(SNIPERS, distance)];

  // Assert
  assert.ok(snipers < 0.2 && snipers < heavy && heavy < light, `${[snipers, heavy, light]}`);
});

test('Duel_Across300Meters_IsForSnipersOnly', () => {
  // Arrange
  const distance = 300;

  // Act
  const [snipers, others] = [worst(SNIPERS, distance), best([...RIFLES, ...SUBMACHINE, ...SIDEARMS], distance)];

  // Assert
  assert.ok(snipers < 2 && others > HOPELESS, `${[snipers, others]}`);
});
