import assert from 'node:assert/strict';
import { test } from 'node:test';

import { packGuns } from '../../scripts/gun-models.mjs';
import { VIEWS } from '../../src/weapon/aim.js';
import { WEAPONS } from '../../src/weapon/catalog.js';
import { refit } from '../../src/weapon/magazine.js';
import { buildModules } from '../../src/weapon/models/modules.js';
import { createModules, standardParts } from '../../src/weapon/modules.js';
import { RACKS } from '../../src/weapon/modules/catalog.js';

const FRAME = 1 / 60;
const settle = (modules) => Array.from({ length: 60 }, () => modules.step(FRAME)).filter(Boolean).length;
const fitAll = (...names) => {
  const modules = createModules();
  for (const [slot, { options }] of Object.entries(RACKS.rifle)) {
    const wanted = options.find(({ name }) => names.includes(name));
    if (wanted) modules.fit('rifle', slot, wanted.name);
  }
  settle(modules);
  return modules;
};

test('Modules_StandardSet_KeepsWeaponAsItWas', () => {
  // Arrange
  const modules = createModules();

  // Act
  const [weapon, view, factors] = [modules.weapon('rifle'), modules.view('rifle'), modules.factors('rifle')];

  // Assert
  assert.deepEqual([weapon, view], [WEAPONS.rifle, VIEWS.rifle]);
  assert.ok(Object.values(factors).every((factor) => factor === 1));
});

test('Modules_AnyOption_KeepsWhatServerChecks', () => {
  // Arrange
  const fields = ['damage', 'interval', 'range', 'falloff', 'pellets'];
  const options = Object.values(RACKS.rifle).flatMap((slot) => slot.options);

  // Act
  const changed = options.filter(({ weapon = {} }) => fields.some((field) => field in weapon));

  // Assert
  assert.deepEqual(changed, []);
});

test('Modules_EveryOptionButStandard_HasGoodAndBadSides', () => {
  // Arrange
  const options = Object.values(RACKS.rifle).flatMap((slot) => slot.options.slice(1));

  // Act
  const free = options.filter(({ good, bad }) => !good.length || !bad.length);

  // Assert
  assert.deepEqual(free, []);
});

test('Modules_EveryPart_ExistsInModel', () => {
  // Arrange
  const { rifle } = JSON.parse(packGuns(new URL('../../models/', import.meta.url)));
  const built = { magazine: [1], ...buildModules(rifle, [0, -0.1, 0, 0, 0, 1, 1, 1, 1]) };

  // Act
  const missing = Object.values(RACKS.rifle).flatMap(({ options }) => options).filter(({ part }) => part && !built[part]?.length);

  // Assert
  assert.deepEqual(missing, []);
  assert.deepEqual(standardParts('rifle'), ['holographic', 'vertical']);
});

test('Fit_LongMagazine_HoldsMoreAndReloadsSlower', () => {
  // Arrange
  const usual = WEAPONS.rifle.reload({ dry: false }).duration;

  // Act
  const weapon = fitAll('long').weapon('rifle');

  // Assert
  assert.equal(weapon.capacity, 45);
  assert.equal(weapon.reload({ dry: false }).duration, usual * 1.25);
});

test('Fit_SeveralModules_EffectsMultiply', () => {
  // Arrange
  const names = ['suppressor', 'angled', 'collimator'];

  // Act
  const modules = fitAll(...names);

  // Assert
  assert.ok(Math.abs(modules.view('rifle').time - VIEWS.rifle.time * 1.15 * 0.78 * 0.8) < 1e-9);
  assert.deepEqual([modules.weapon('rifle').quiet, modules.view('rifle').reticle.ring], [true, 0]);
});

test('Fit_AnotherSight_OldLeavesThenNewArrives', () => {
  // Arrange
  const modules = createModules();
  const sights = () => Object.entries(modules.place('rifle')).filter(([part]) => part !== 'vertical');

  // Act
  modules.fit('rifle', 'sight', 'collimator');
  modules.step(0.1);
  const [leaving] = sights();
  modules.step(0.15);
  const [arriving] = sights();
  const seated = settle(modules);
  const [fitted] = sights();

  // Assert
  assert.deepEqual([leaving[0], arriving[0], fitted[0], seated], ['holographic', 'collimator', 'collimator', 1]);
  assert.ok(leaving[1].shift[1] > 0 && arriving[1].shift[1] > 0);
  assert.ok(fitted[1].shift.every((value) => value === 0));
});

test('Fit_SameModule_ChangesNothing', () => {
  // Arrange
  const modules = createModules();

  // Act
  const done = modules.fit('rifle', 'sight', 'holographic');

  // Assert
  assert.deepEqual([done, modules.swap], [false, null]);
});

test('Reset_FittedWeapon_ReturnsStandardModules', () => {
  // Arrange
  const modules = fitAll('suppressor', 'long');

  // Act
  modules.reset('rifle');

  // Assert
  assert.deepEqual(modules.weapon('rifle'), WEAPONS.rifle);
});

test('Refit_SmallerMagazine_ReturnsExtraRoundsToReserve', () => {
  // Arrange
  const store = { loaded: 30, reserve: 60 };

  // Act
  const [smaller, bigger] = [20, 45].map((capacity) => refit(store, capacity));

  // Assert
  assert.deepEqual([smaller, bigger], [{ loaded: 20, reserve: 70 }, store]);
});
