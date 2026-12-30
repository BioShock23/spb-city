import assert from 'node:assert/strict';
import { test } from 'node:test';

import { layOut } from '../../src/weapon/bench/layout.ts';
import { WEAPONS } from '../../src/weapon/catalog.ts';
import { BATTLE, MODULE } from '../../src/weapon/crates/grid.ts';
import { RACKS } from '../../src/weapon/modules/catalog.ts';
import { createStash, FINDS } from '../../src/weapon/modules/stash.ts';
import { NOTHING } from '../../src/weapon/pack.ts';
import { startRig } from '../support/weapon-rig.ts';
import type { WeaponName } from '../../src/weapon/catalog.ts';
import type { Cell, Crate } from '../../src/weapon/crates/grid.ts';
import type { Rig } from '../support/weapon-rig.ts';

const NAMES = Object.keys(WEAPONS) as WeaponName[];
const COUNT = Object.keys(FINDS).length;
const CELL = { column: 2001, row: 1999 };
const packOf = (...weapons: WeaponName[]) => ({ ...NOTHING, weapons });
const BAG = { number: 7, pack: packOf('rifle'), x: 0, y: 1, height: 0 };

const optionsOf = (name: WeaponName) => Object.entries(RACKS[name]).flatMap(([slot, { options }]) => options.map((option) => ({ slot, option: option.name })));

const start = () => startRig({ battle: true, overrides: { freeAt: (x: number, y: number) => [x, y] } });

const moduleCrates = (rig: Rig) => BATTLE.cellsAround(0, 0, 12).map((cell: Cell) => BATTLE.placeCrate(rig.game, cell) as Crate).filter(({ weapon }) => weapon === MODULE);

const standAt = (rig: Rig, { x, y }: { x: number; y: number }) => {
  Object.assign(rig.game.player, { x, y: y - 1 });
  rig.frames(130);
};

const openModules = (rig: Rig, count: number) => {
  for (const crate of moduleCrates(rig).slice(0, count)) {
    standAt(rig, crate);
    rig.key('KeyE');
  }
};

const giveRifle = (rig: Rig) => {
  const { x, y } = rig.game.player;
  rig.weapon.bags.add({ ...BAG, x, y });
  rig.weapon.bags.lifted(BAG.number, BAG.pack, true);
  rig.seconds(1);
};

const choose = (rig: Rig, slot: string, option: string) => {
  const { x, y } = layOut(RACKS.rifle, { width: innerWidth, height: innerHeight }).find((tile) => tile.slot === slot && tile.option === option)!;
  const move = (right: number, down: number) => {
    const event = new PointerEvent('pointermove', { bubbles: true });
    Object.defineProperties(event, { movementX: { value: right }, movementY: { value: down } });
    rig.send(event);
  };
  move(-5000, -5000);
  move(innerWidth / 2 + x, innerHeight / 2 + y);
  rig.click();
};

test('Take_SameCrateAgainAndAgain_GivesEveryModuleOnce', () => {
  // Arrange
  const stash = createStash();

  // Act
  const finds = Array.from({ length: COUNT + 1 }, () => stash.take(CELL));

  // Assert
  assert.equal(new Set(finds.slice(0, COUNT)).size, COUNT);
  assert.equal(finds[COUNT], null);
});

test('Has_NothingFound_OnlyStandardModules', () => {
  // Arrange
  const stash = createStash();

  // Act
  const open = NAMES.flatMap((name) => optionsOf(name).filter(({ slot, option }) => stash.has(name, slot, option)).map(({ slot, option }) => [name, slot, option]));

  // Assert
  assert.ok(open.every(([name, slot, option]) => RACKS[name as WeaponName][slot].options[0].name === option));
});

test('Has_EverythingFound_OpensEveryModuleOfEveryWeapon', () => {
  // Arrange
  const stash = createStash();

  // Act
  for (let i = 0; i < COUNT; i++) stash.take(CELL);

  // Assert
  assert.deepEqual(NAMES.flatMap((name) => optionsOf(name).filter(({ slot, option }) => !stash.has(name, slot, option))), []);
});

test('KeyE_ModuleCrateWithBareHands_KeepsModuleForLater', async () => {
  // Arrange
  const rig = await start();
  const crate = moduleCrates(rig)[0];
  const find = rig.weapon.stash.inside(crate)!;
  standAt(rig, crate);
  const offered = rig.find('#loot span').textContent;

  // Act
  rig.key('KeyE');
  rig.frames(1);

  // Assert
  assert.equal(offered, `Взять ${FINDS[find].take}`);
  assert.notEqual(rig.weapon.stash.inside(crate), find);
  assert.equal(rig.find('#loot').hidden, true);
  assert.deepEqual([rig.weapon.state.name, rig.weapon.owned()], [null, []]);
});

test('Bench_ModuleNotFound_IsShownButCannotBeFitted', async () => {
  // Arrange
  const rig = await start();
  giveRifle(rig);
  rig.key('KeyX');
  const missing = rig.document.querySelectorAll('#bench .missing').length;

  // Act
  choose(rig, 'muzzle', 'suppressor');

  // Assert
  assert.ok(missing > 0);
  assert.equal(rig.weapon.modules.fitted('rifle').muzzle, 'hider');
});

test('Bench_ModulesFoundBeforeWeapon_CanBeFitted', async () => {
  // Arrange
  const rig = await start();
  openModules(rig, COUNT);
  giveRifle(rig);
  const noticed = rig.find('#fit').classList.contains('fresh');

  // Act
  rig.key('KeyX');
  choose(rig, 'muzzle', 'suppressor');
  rig.frames(1);

  // Assert
  assert.equal(rig.weapon.modules.fitted('rifle').muzzle, 'suppressor');
  assert.deepEqual([noticed, rig.find('#fit').classList.contains('fresh')], [true, false]);
});

test('Take_WeaponDroppedAndFoundAgain_KeepsItsModules', async () => {
  // Arrange
  const rig = await start();
  openModules(rig, COUNT);
  giveRifle(rig);
  rig.weapon.modules.fit('rifle', 'magazine', 'long');

  // Act
  const { x, y } = rig.game.player;
  const lift = (number: number, weapon: WeaponName) => {
    rig.weapon.bags.add({ ...BAG, number, pack: packOf(weapon), x, y });
    rig.weapon.bags.lifted(number, packOf(weapon), true);
  };
  lift(20, 'shotgun');
  rig.weapon.select('rifle');
  lift(21, 'mp9');
  const dropped = !rig.weapon.owned().includes('rifle');
  lift(22, 'rifle');

  // Assert
  assert.ok(dropped);
  assert.equal(rig.weapon.modules.fitted('rifle').magazine, 'long');
});

test('Reset_NewRound_LosesModules', async () => {
  // Arrange
  const rig = await start();
  const crate = moduleCrates(rig)[0];
  const find = rig.weapon.stash.inside(crate);
  openModules(rig, 3);

  // Act
  rig.weapon.reset();

  // Assert
  assert.equal(rig.weapon.stash.inside(crate), find);
  assert.equal(rig.weapon.stash.has('rifle', 'muzzle', 'suppressor'), false);
});

test('Find_OnPhone_StandsOnWeaponByItself', async () => {
  // Arrange
  const rig = await start();
  const { matchMedia } = globalThis;
  globalThis.matchMedia = ((query: string) => ({ ...matchMedia(query), matches: query.includes('coarse') })) as typeof matchMedia;

  // Act
  openModules(rig, COUNT);
  giveRifle(rig);
  globalThis.matchMedia = matchMedia;

  // Assert
  const { sight, muzzle, grip, magazine } = rig.weapon.modules.fitted('rifle');
  assert.deepEqual([sight, muzzle, grip, magazine], ['holographic', 'suppressor', 'vertical', 'long']);
});
