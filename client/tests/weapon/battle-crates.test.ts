import assert from 'node:assert/strict';
import { test } from 'node:test';

import { createGame } from '../support/game.ts';
import { loadCrates } from '../support/subjects/crates.ts';
import { createKit, instancesOf } from '../support/weapon-kit.ts';
import { SEALED } from '../../src/weapon/crates/sealed.ts';
import type { Cell, Crate } from '../../src/weapon/crates/grid.ts';

const { BARE, BATTLE, CITY, createArsenal, createCrates, MEDKIT, MODULE } = await loadCrates();
const MESHES = Object.fromEntries(BATTLE.found.map((name: string) => [name, () => Array(9 * 3).fill(0)]));

const setUp = (overrides?: object) => {
  const game = createGame(overrides);
  const crates = createCrates(game, MESHES, { battle: true });
  const wait = (from: number, frames = 130) => {
    for (let i = 0; i < frames; i++) crates.step(from + i);
  };
  return { game, crates, wait };
};

test('PlaceCrate_BattleCell_IsSameForEveryPlayerInsideFiftyMetres', () => {
  // Arrange
  const cell = { column: 2001, row: 1999 };

  // Act
  const [first, second] = [{ x: 0, y: 0 }, { x: 500, y: 40 }].map((pl) => BATTLE.placeCrate(createGame({ player: pl }), cell));

  // Assert
  assert.deepEqual(first, second);
  assert.ok(first.x >= 50 && first.x < 100 && first.y >= -50 && first.y < 0);
});

test('PlaceCrate_ManyBattleCells_HeavyBeatsPistolsAndSnipersStayRare', () => {
  // Arrange
  const game = createGame();

  // Act
  const found = BATTLE.cellsAround(0, 0, 20).map((cell: Cell) => BATTLE.placeCrate(game, cell).weapon);

  // Assert
  const share = (...names: string[]) => found.filter((name: string) => names.includes(name)).length / found.length;
  assert.ok(Math.abs(share(MEDKIT) - 0.2) < 0.05, `${share(MEDKIT)}`);
  assert.ok(Math.abs(share(MODULE) - 0.33) < 0.05, `${share(MODULE)}`);
  assert.ok(share('mrad', 'barrett') > 0 && share('mrad', 'barrett') < 0.05);
  assert.ok(share('pistol', 'beretta') < share('rifle', 'scar', 'aa12') * 0.7);
  assert.ok(share('mp9', 'apc9', 'shotgun') > share('rifle', 'scar', 'aa12'));
});

test('Step_PlayerWalksFar_KeepsCratesNearby', () => {
  // Arrange
  const { game, crates, wait } = setUp();

  // Act
  for (let i = 0; i < 60; i++) {
    game.player.x += 25;
    wait(i * 100, 15);
  }
  const before = crates.all().length;
  wait(6000);

  // Assert
  assert.ok(before > 90, `${before}`);
  assert.equal(crates.all().length, 121);
});

test('Draw_BattleCrates_FarOnesAreOnlyBeams', () => {
  // Arrange
  const { crates, wait } = setUp();
  wait(0);
  const kit = createKit();

  // Act
  crates.draw(kit);

  // Assert
  const beams = kit.meshes.filter(({ geometry }) => geometry.index).flatMap(instancesOf);
  const models = kit.meshes.filter(({ geometry }) => !geometry.index).flatMap(instancesOf);
  assert.equal(beams.length, 121);
  assert.ok(models.length > 5 && models.length < 25, `${models.length}`);
});

test('Draw_CratesHidden_ShowsNothing', () => {
  // Arrange
  const { crates, wait } = setUp();
  wait(0);
  const kit = createKit();
  crates.draw(kit);

  // Act
  crates.draw(kit, false);

  // Assert
  assert.equal(kit.meshes.flatMap(instancesOf).length, 0);
});

test('Reset_OpenedCrate_IsFullAgain', () => {
  // Arrange
  const { crates, wait } = setUp();
  wait(0);
  const { column, row } = crates.nearest();
  crates.open({ column, row }, Infinity);

  // Act
  crates.reset();
  wait(1000);

  // Assert
  assert.ok(crates.all().some((crate: Crate) => crate.column === column && crate.row === row));
});

test('Take_BareHandsRifleCrate_GivesNoPistolRounds', () => {
  // Arrange
  const { slots, ammo, take } = createArsenal(BARE);

  // Act
  const deal = take('rifle', null);

  // Assert
  assert.deepEqual([deal, slots], [{ kind: 'new', name: 'rifle' }, ['rifle', null]]);
  assert.deepEqual([ammo.rifle, ammo.pistol], [{ loaded: 30, reserve: 60 }, { loaded: 0, reserve: 0 }]);
});

test('Take_PistolCarried_AnyCrateAddsPistolRounds', () => {
  // Arrange
  const { ammo, take } = createArsenal(BARE);
  take('pistol', null);

  // Act
  take('rifle', 'pistol');

  // Assert
  assert.deepEqual(ammo.pistol, { loaded: 15, reserve: 60 });
});

test('Take_FromBag_GivesOneSpareMagazine', () => {
  // Arrange
  const { ammo, take } = createArsenal(BARE);
  take('pistol', null);

  // Act
  take('shotgun', 'pistol', { bag: true });

  // Assert
  assert.deepEqual([ammo.shotgun, ammo.pistol], [{ loaded: 7, reserve: 7 }, { loaded: 15, reserve: 30 }]);
});

test('Take_SameWeaponFromBag_AddsItsRounds', () => {
  // Arrange
  const { ammo, take } = createArsenal(BARE);
  take('shotgun', null, { bag: true });

  // Act
  const { kind } = take('shotgun', 'shotgun', { bag: true });

  // Assert
  assert.deepEqual([kind, ammo.shotgun], ['ammo', { loaded: 7, reserve: 21 }]);
});

test('Reset_AfterFight_HandsAreBareAgain', () => {
  // Arrange
  const arsenal = createArsenal(BARE);
  const { ammo, slots } = arsenal;
  arsenal.take('pistol', null);
  arsenal.take('rifle', 'pistol');

  // Act
  arsenal.reset();

  // Assert
  assert.deepEqual([slots, ammo.rifle, ammo.pistol], [[null, null], { loaded: 0, reserve: 0 }, { loaded: 0, reserve: 0 }]);
});

test('PlaceCrate_NoStreetNearby_StandsInOpenYardOnlyInBattle', () => {
  // Arrange
  const game = createGame({ streetAt: () => '' });
  const cell = BATTLE.cellAt(10, 10);

  // Act
  const [city, yard] = [CITY, BATTLE].map((grid) => grid.placeCrate(game, grid.cellAt(10, 10)));

  // Assert
  assert.equal(city, null);
  assert.deepEqual(BATTLE.cellAt(yard.x, yard.y), cell);
});

test('PlaceCrate_SealedYard_StandsOnlyByStreet', () => {
  // Arrange
  const [column, row] = [...SEALED][0].split(':').map(Number);

  // Act
  const [yard, street] = ['', 'Невский проспект'].map((name) => BATTLE.placeCrate(createGame({ streetAt: () => name }), { column, row }));

  // Assert
  assert.equal(yard, null);
  assert.notEqual(street, null);
});
