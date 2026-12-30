import assert from 'node:assert/strict';
import { test } from 'node:test';

import { packGuns } from '../../scripts/gun-models.ts';
import { VIEWS } from '../../src/weapon/aim.ts';
import { WEAPONS } from '../../src/weapon/catalog.ts';
import { refit } from '../../src/weapon/magazine.ts';
import { buildModules } from '../../src/weapon/models/modules.ts';
import { createModules, standardParts } from '../../src/weapon/modules.ts';
import { RACKS } from '../../src/weapon/modules/catalog.ts';
import type { Reload } from '../../src/weapon/reload/plan.ts';

const fitAll = (...names: string[]) => {
  const modules = createModules();
  for (const [slot, { options }] of Object.entries(RACKS.rifle!)) {
    const wanted = options.find(({ name }) => names.includes(name));
    if (wanted) modules.fit('rifle', slot, wanted.name);
  }
  return modules;
};

test('Modules_SightAndGripFitted_WeaponAsInCatalog', () => {
  // Arrange
  const modules = fitAll('holographic', 'vertical');

  // Act
  const [weapon, view, factors] = [modules.weapon('rifle'), modules.view('rifle'), modules.factors('rifle')];

  // Assert
  assert.deepEqual([weapon, view], [WEAPONS.rifle, VIEWS.rifle]);
  assert.ok(Object.values(factors).every((factor) => factor === 1));
});

test('Modules_AnyOption_KeepsWhatServerChecks', () => {
  // Arrange
  const fields = ['damage', 'interval', 'range', 'falloff', 'pellets'];
  const options = Object.values(RACKS.rifle!).flatMap((slot) => slot.options);

  // Act
  const changed = options.filter(({ weapon = {} }) => fields.some((field) => field in weapon));

  // Assert
  assert.deepEqual(changed, []);
});

test('Modules_FoundWeapon_KicksMoreAndAimsSlower', () => {
  // Arrange
  const modules = createModules();

  // Act
  const [weapon, view] = [modules.weapon('rifle'), modules.view('rifle')];

  // Assert
  assert.ok(weapon.climb > WEAPONS.rifle.climb && view.time > VIEWS.rifle.time && view.zoom < VIEWS.rifle.zoom);
});

test('Modules_EveryOptionButStandard_HasGoodSide', () => {
  // Arrange
  const options = Object.values(RACKS.rifle!).flatMap((slot) => slot.options.slice(1));

  // Act
  const useless = options.filter(({ good }) => !good.length);

  // Assert
  assert.deepEqual(useless, []);
});

test('Hand_WithoutGrip_HoldsHandguard', () => {
  // Arrange
  const grips = ['none', 'vertical', 'angled', 'pointer'];

  // Act
  const hands = grips.map((grip) => fitAll(grip).hand('rifle'));

  // Assert
  assert.deepEqual(hands, ['openHand', 'hand', 'hand', 'openHand']);
});

test('Modules_EveryPart_ExistsInModel', () => {
  // Arrange
  const { rifle } = JSON.parse(packGuns(new URL('../../models/', import.meta.url)));
  const built = { magazine: [1], ...buildModules(rifle, [0, -0.1, 0, 0, 0, 1, 1, 1, 1]) };

  // Act
  const missing = Object.values(RACKS.rifle!).flatMap(({ options }) => options).filter(({ part }) => part && !(built as Record<string, number[]>)[part]?.length);

  // Assert
  assert.deepEqual(missing, []);
  assert.deepEqual(standardParts('rifle'), ['irons']);
});

test('Fit_LongMagazine_HoldsMoreAndReloadsSlower', () => {
  // Arrange
  const usual = WEAPONS.rifle.reload({ dry: false } as Parameters<Reload>[0]).duration;

  // Act
  const weapon = fitAll('long').weapon('rifle');

  // Assert
  assert.equal(weapon.capacity, 45);
  assert.equal(weapon.reload({ dry: false } as Parameters<Reload>[0]).duration, usual * 1.25);
});

test('Fit_SeveralModules_EffectsMultiply', () => {
  // Arrange
  const names = ['suppressor', 'angled', 'collimator'];

  // Act
  const modules = fitAll(...names);

  // Assert
  assert.ok(Math.abs(modules.view('rifle').time - VIEWS.rifle.time * 1.15 * 0.78 * 0.8) < 1e-9);
  assert.deepEqual([modules.weapon('rifle').quiet, modules.view('rifle')!.reticle!.ring], [true, 0]);
});

test('Fit_AnotherSight_ReplacesOldAtOnce', () => {
  // Arrange
  const modules = createModules();

  // Act
  const [before, done, after] = [modules.parts('rifle'), modules.fit('rifle', 'sight', 'collimator'), modules.parts('rifle')];

  // Assert
  assert.deepEqual([before, done, after], [['irons'], true, ['collimator']]);
});

test('Fit_SameModule_ChangesNothing', () => {
  // Arrange
  const modules = createModules();

  // Act
  const done = modules.fit('rifle', 'sight', 'irons');

  // Assert
  assert.equal(done, false);
});

test('Reset_FittedWeapon_ReturnsStandardModules', () => {
  // Arrange
  const modules = fitAll('suppressor', 'long');

  // Act
  modules.reset('rifle');

  // Assert
  assert.deepEqual(modules.fitted('rifle'), createModules().fitted('rifle'));
});

test('Refit_SmallerMagazine_ReturnsExtraRoundsToReserve', () => {
  // Arrange
  const store = { loaded: 30, reserve: 60 };

  // Act
  const [smaller, bigger] = [20, 45].map((capacity) => refit(store, capacity));

  // Assert
  assert.deepEqual([smaller, bigger], [{ loaded: 20, reserve: 70 }, store]);
});
