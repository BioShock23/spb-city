import assert from 'node:assert/strict';
import { test } from 'node:test';

import { NOTHING } from '../../src/weapon/pack.ts';
import { loadCrates } from '../support/subjects/crates.ts';
import { startRig } from '../support/weapon-rig.ts';
import type { Rig } from '../support/weapon-rig.ts';
import type { PerspectiveCamera } from 'three';
import type { LyingBag } from '../../src/weapon/bags.ts';
import type { WeaponName } from '../../src/weapon/catalog.ts';
import type { Pack } from '../../src/net/protocol.ts';

const { BATTLE } = await loadCrates();
const CELLS = BATTLE.cellsAround(0, 0, 2);

const start = async (options?: object) => {
  const rig = await startRig({ battle: true, overrides: { freeAt: (x: number, y: number) => [x, y] }, ...options });
  rig.game.player.yaw = 0;
  return rig;
};

/** Раскладывает вещи по ящикам с номерами от единицы и говорит, где те стоят. */
const fill = (rig: Pick<Rig, 'weapon' | 'game'>, ...packs: Partial<Pack>[]) => {
  rig.weapon.fillCrates(packs.map((pack, i) => ({ number: i + 1, cell: CELLS[i], pack: { ...NOTHING, ...pack } })));
  return packs.map((_, i) => BATTLE.placeCrate(rig.game, CELLS[i]));
};

const standAt = (rig: Rig, { x, y }: { x: number; y: number }) => {
  Object.assign(rig.game.player, { x, y: y - 1 });
  rig.frames(130);
};

const prompt = ({ find }: Rig) => (find('#loot').hidden ? null : find('#loot span').textContent);
const packOf = (...weapons: WeaponName[]): Pack => ({ ...NOTHING, weapons });
const BAG: LyingBag = { number: 7, pack: packOf('shotgun'), x: 0, y: 1, height: 0 };

/** Город, где ящиков нет, чтобы не мешали сумкам. */
const startWithBag = async (bag: LyingBag = BAG) => {
  const rig = await start({ overrides: { freeAt: () => null } });
  rig.weapon.bags.add(bag);
  rig.frames(1);
  return rig;
};

test('Start_Battle_HandsAreEmptyAndEverythingWorks', async () => {
  // Arrange
  const rig = await start();

  // Act
  rig.click();
  rig.key('KeyR');
  rig.key('Digit1');
  rig.wheel(100, 1000);
  rig.seconds(1);

  // Assert
  assert.deepEqual([rig.weapon.state.name, rig.weapon.owned(), rig.shots.length], [null, [], 0]);
  assert.deepEqual([rig.find('#gun').hidden, rig.find('#ammo').hidden, rig.find('#arms').querySelectorAll('.free').length], [true, true, 2]);
  assert.deepEqual([rig.weapon.walkSpeed(), rig.weapon.lookSpeed(), rig.weapon.view(0.1, 0.2, 0, {} as PerspectiveCamera)], [1, 1, [0.1, 0.2, 0]]);
});

test('KeyE_OnlyWeaponInCrate_ArmsPlayerAtOnce', async () => {
  // Arrange
  const rig = await start();
  const [crate] = fill(rig, packOf('scar'));
  standAt(rig, crate);

  // Act
  rig.key('KeyE');
  rig.seconds(1);
  rig.click();

  // Assert
  assert.deepEqual([rig.weapon.state.name, rig.weapon.owned(), rig.shots.length], ['scar', ['scar'], 1]);
});

test('KeyE_PressedTwiceAtTheCrate_DoesNotReachTheGame', async () => {
  // Arrange
  const rig = await start();
  standAt(rig, fill(rig, packOf('rifle'))[0]);
  const heard = [];
  addEventListener('keydown', ({ code }) => heard.push(code));

  // Act
  rig.key('KeyE');
  rig.frames(6);
  rig.key('KeyE');
  const twice = heard.length;
  rig.seconds(1);
  rig.key('KeyE');

  // Assert
  assert.deepEqual([twice, heard.length], [0, 1]);
});

test('KeyE_MedkitCrates_StockHoldsThree', async () => {
  // Arrange
  const rig = await start();
  const counts = [];
  const places = fill(rig, { kits: 1 }, { kits: 1 }, { kits: 1 }, { kits: 1 });

  // Act
  for (const place of places) {
    standAt(rig, place);
    rig.key('KeyE');
    counts.push(rig.weapon.kits.count);
  }
  rig.frames(1);

  // Assert
  assert.deepEqual(counts, [1, 2, 3, 3]);
  assert.deepEqual([rig.weapon.state.name, rig.find('#kits b').textContent], [null, '3']);
});

test('KeyE_CratesClosed_TakesNothingAndOffersNothing', async () => {
  // Arrange
  const rig = await start();
  rig.weapon.allowLoot({ shown: false, open: false });
  standAt(rig, fill(rig, packOf('rifle'))[0]);

  // Act
  rig.key('KeyE');
  rig.frames(1);

  // Assert
  assert.deepEqual([rig.weapon.owned(), prompt(rig), rig.find('#crate').hidden], [[], null, true]);
});

for (const [distance, hidden] of [[50, false], [70, true]] as const)
  test(`Mark_BareHandsCrateIn${distance}Metres_HiddenIs${hidden}`, async () => {
    // Arrange
    const rig = await start({ overrides: { freeAt: () => null } });

    // Act
    rig.weapon.bags.add({ ...BAG, y: distance });
    rig.frames(1);

    // Assert
    assert.equal(rig.find('#crate').hidden, hidden);
  });

test('Mark_ArmedWithRounds_IsHiddenDespiteFreeSlot', async () => {
  // Arrange
  const rig = await startWithBag();
  rig.key('KeyE');

  // Act
  rig.weapon.bags.add({ ...BAG, number: 8, pack: packOf('rifle'), y: 30 });
  rig.frames(1);

  // Assert
  assert.equal(rig.find('#crate').hidden, true);
});

test('DrawMap_FindsAround_ShowsOnlyNearerThanSeventyMetres', async () => {
  // Arrange
  const rig = await startWithBag();
  rig.weapon.bags.add({ ...BAG, number: 8, y: 80 });
  let marks = 0;
  const canvas = { beginPath() {}, roundRect: () => marks++, moveTo() {}, lineTo() {}, closePath() {}, fill() {}, stroke() {} };

  // Act
  rig.weapon.drawMap(canvas as unknown as CanvasRenderingContext2D, 1, 130);

  // Assert
  assert.equal(marks, 1);
});

test('KeyE_BagServerGivesItToPlayer_ArmsWithOneSpareMagazine', async () => {
  // Arrange
  const asked: unknown[] = [];
  const rig = await startWithBag();
  rig.weapon.bags.askWith((number, pack) => Boolean(asked.push([number, pack])));

  // Act
  rig.key('KeyE');
  rig.key('KeyE');
  const before = rig.weapon.state.name;
  rig.weapon.bags.lifted(7, BAG.pack, true);
  rig.frames(1);

  // Assert
  assert.deepEqual([asked, before, rig.weapon.state.name], [[[7, BAG.pack]], null, 'shotgun']);
  assert.deepEqual([rig.weapon.ammo.shotgun, prompt(rig)], [{ loaded: 7, reserve: 7 }, null]);
});

test('KeyE_BagTakenByOther_TellsPlayerHeIsLate', async () => {
  // Arrange
  const rig = await startWithBag();
  rig.weapon.bags.askWith(() => true);
  rig.key('KeyE');

  // Act
  rig.weapon.bags.lifted(7, BAG.pack, false);
  rig.weapon.bags.lifted(7, NOTHING, true);
  rig.frames(1);

  // Assert
  assert.deepEqual([rig.weapon.owned(), prompt(rig), rig.find('#loot').classList.contains('news')], [[], 'Тебя опередили', true]);
});

for (const [name, mode, g, height, offered] of [['OnSameRoof', 'roof', 20, 20, true], ['OnRoofAbove', 'walk', 0, 20, false], ['InCar', 'car', 0, 0, false]] as const)
  test(`Prompt_Bag${name}_OfferedIs${offered}`, async () => {
    // Arrange
    const rig = await startWithBag({ ...BAG, height });
    rig.game.mode = mode;
    rig.game.player.g = g;

    // Act
    rig.frames(1);

    // Assert
    assert.equal(prompt(rig) !== null, offered);
  });

test('Prompt_CrateAndBagNearby_OffersNearest', async () => {
  // Arrange
  const rig = await start();
  const [crate] = fill(rig, packOf('rifle'));
  standAt(rig, crate);

  // Act
  rig.weapon.bags.add({ ...BAG, pack: packOf('barrett'), x: crate.x, y: crate.y - 1.2 });
  rig.key('KeyE');

  // Assert
  assert.equal(rig.weapon.state.name, 'barrett');
});

test('Reset_AfterFight_EverythingIsAsAtStart', async () => {
  // Arrange
  const rig = await startWithBag();
  rig.key('KeyE');
  rig.weapon.bags.add({ ...BAG, number: 9 });
  rig.weapon.kits.add();

  // Act
  rig.weapon.reset();
  rig.frames(1);

  // Assert
  assert.deepEqual([rig.weapon.state.name, rig.weapon.owned(), rig.weapon.bags.all(), rig.weapon.kits.count], [null, [], [], 0]);
});

test('Running_KeptCalm_IsNotAllowed', async () => {
  // Arrange
  const rig = await start();

  // Act
  rig.weapon.keepCalm(true);
  const calm = rig.weapon.running(true, 1);
  rig.weapon.keepCalm(false);

  // Assert
  assert.deepEqual([calm, rig.weapon.running(true, 1)], [false, true]);
});

test('Running_ShotInLastBattleThenEmptyHands_IsAllowed', async () => {
  // Arrange
  const rig = await startWithBag();
  rig.key('KeyE');
  rig.seconds(1);
  rig.click();
  const rightAfterShot = rig.weapon.running(true, 1);

  // Act
  rig.weapon.reset();
  rig.seconds(1);

  // Assert
  assert.deepEqual([rightAfterShot, rig.weapon.state.name, rig.weapon.running(true, 1)], [false, null, true]);
});

test('AllowLoot_CityLoadedDuringGathering_CratesArePlacedAnew', async () => {
  // Arrange
  let loaded = false;
  const rig = await start({ overrides: { freeAt: (x: number, y: number) => (loaded ? [x, y] : null) } });
  rig.weapon.allowLoot({ shown: false, open: false });
  fill(rig, packOf('rifle'));
  rig.frames(130);
  loaded = true;

  // Act
  rig.weapon.allowLoot({ shown: true, open: true });
  standAt(rig, BATTLE.placeCrate(rig.game, CELLS[0]));
  rig.key('KeyE');

  // Assert
  assert.equal(rig.weapon.state.name, 'rifle');
});

test('KeyE_CrateWithManyThings_OpensMenuAndHeldKeyTakesAll', async () => {
  // Arrange
  const rig = await start();
  const asked: unknown[] = [];
  rig.weapon.bags.askWith((number, pack) => Boolean(asked.push([number, pack])));
  const inside: Pack = { weapons: ['scar'], kits: 1, modules: ['dot'] };
  standAt(rig, fill(rig, inside)[0]);
  const offered = prompt(rig);

  // Act
  rig.send(new KeyboardEvent('keydown', { code: 'KeyE', bubbles: true, cancelable: true }));
  rig.frames(1);
  const opened = rig.weapon.search.bag !== null;
  rig.seconds(1);
  rig.weapon.bags.lifted(1, inside, true);
  rig.frames(1);

  // Assert
  assert.deepEqual([offered, opened, asked], ['Ящик', true, [[1, inside]]]);
  assert.deepEqual([rig.weapon.owned(), rig.weapon.kits.count, rig.weapon.stash.found()], [['scar'], 1, ['dot']]);
  assert.deepEqual([rig.weapon.ammo.scar.reserve > rig.weapon.ammo.scar.loaded, rig.weapon.search.bag, prompt(rig)], [true, null, null]);
});

test('Crate_OtherTakesTheGun_OnlyTheRestIsOffered', async () => {
  // Arrange
  const rig = await start();
  standAt(rig, fill(rig, { weapons: ['scar'], kits: 1 })[0]);

  // Act
  rig.weapon.bags.lifted(1, packOf('scar'), false);
  rig.frames(1);
  rig.key('KeyE');

  // Assert
  assert.deepEqual([rig.weapon.owned(), rig.weapon.kits.count], [[], 1]);
});

test('DrawMap_CrateWithNothingNew_IsNotShown', async () => {
  // Arrange
  const rig = await start();
  const places = fill(rig, { modules: ['dot'] }, { modules: ['dot'] });
  standAt(rig, places[0]);
  const countMarks = () => {
    let marks = 0;
    const canvas = { beginPath() {}, roundRect: () => marks++, moveTo() {}, lineTo() {}, closePath() {}, fill() {}, stroke() {} };
    rig.weapon.drawMap(canvas as unknown as CanvasRenderingContext2D, 1, 200);
    return marks;
  };
  const before = countMarks();

  // Act
  rig.key('KeyE');
  rig.frames(1);

  // Assert
  assert.deepEqual([before, countMarks()], [2, 0]);
});

test('Kits_OfferedToWounded_RowIsHighlightedNextToKey', async () => {
  // Arrange
  const rig = await start();
  rig.weapon.kits.add();
  rig.frames(1);
  const calm = rig.find('#kits').classList.contains('hurt');

  // Act
  rig.weapon.kits.offer(true);
  rig.frames(1);

  // Assert
  assert.deepEqual([calm, rig.find('#kits').classList.contains('hurt'), rig.find('#kits kbd').textContent], [false, true, '4']);
});

test('Bags_KnownBagToldAgain_ChangesContentAndEmptyOneDisappears', async () => {
  // Arrange
  const rig = await start({ overrides: { freeAt: () => null } });
  rig.weapon.bags.add({ ...BAG, number: 8, pack: packOf('rifle'), height: 3 });
  rig.weapon.bags.add({ ...BAG, number: 9, pack: packOf('rifle') });

  // Act
  rig.weapon.bags.add({ ...BAG, number: 8, pack: packOf('mp9'), height: 50 });
  rig.weapon.bags.add({ ...BAG, number: 9, pack: packOf() });

  // Assert
  assert.deepEqual(rig.weapon.bags.all().map(({ number, pack, height }) => [number, pack.weapons, height]), [[8, ['mp9'], 3]]);
});
