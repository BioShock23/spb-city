import assert from 'node:assert/strict';
import { test } from 'node:test';

import { NOTHING } from '../../src/weapon/pack.ts';
import { cellAt, layOut } from '../../src/weapon/search/layout.ts';
import { matrixOf } from '../../src/weapon/search/plane.ts';
import { createGame } from '../support/game.ts';
import { startRig } from '../support/weapon-rig.ts';
import type { Pack } from '../../src/net/protocol.ts';
import type { Cell } from '../../src/weapon/search/layout.ts';
import type { Rig } from '../support/weapon-rig.ts';

const PACK: Pack = { weapons: ['shotgun'], kits: 2, modules: ['suppressor', 'long'] };

const start = async (pack: Pack = PACK) => {
  const rig = await startRig({ battle: true, overrides: { freeAt: () => null } });
  rig.game.player.yaw = 0;
  rig.weapon.bags.add({ number: 7, pack, x: 0, y: 1.5, height: 0 });
  rig.frames(1);
  return rig;
};

const prompt = ({ find }: Rig) => (find('#loot').hidden ? null : find('#loot span').textContent);

const open = (rig: Rig) => {
  rig.key('KeyE');
  rig.send(new KeyboardEvent('keyup', { code: 'KeyE', bubbles: true }));
  rig.seconds(1);
};

const left = (rig: Rig) => rig.weapon.bags.all().map(({ pack }) => pack);

const belongings = ({ weapon }: Rig) => ({ weapons: weapon.owned(), kits: weapon.kits.count, modules: weapon.stash.found() });

test('KeyE_BagWithManyThings_OpensItAndTakesNothing', async () => {
  // Arrange
  const rig = await start();
  const offered = prompt(rig);

  // Act
  open(rig);

  // Assert
  assert.equal(offered, 'Обыскать рюкзак');
  assert.equal(rig.weapon.search.bag?.number, 7);
  assert.deepEqual([left(rig), belongings(rig)], [[PACK], NOTHING]);
});

test('KeyE_PressedAgain_TakesOnlyThingUnderCursor', async () => {
  // Arrange
  const rig = await start();
  open(rig);

  // Act
  open(rig);

  // Assert
  assert.deepEqual(belongings(rig), { ...NOTHING, weapons: PACK.weapons });
  assert.deepEqual(left(rig), [{ ...PACK, weapons: [] }]);
});

test('KeyE_Held_TakesEverythingAndBagDisappears', async () => {
  // Arrange
  const rig = await start();

  // Act
  rig.key('KeyE');
  rig.seconds(1);

  // Assert
  assert.deepEqual(belongings(rig), PACK);
  assert.deepEqual([left(rig), rig.weapon.search.bag, prompt(rig)], [[], null, null]);
});

test('KeyE_HeldWithBothSlotsTaken_KeepsOwnWeapons', async () => {
  // Arrange
  const rig = await start({ ...PACK, weapons: ['scar'] });
  rig.weapon.bags.lifted(0, { ...NOTHING, weapons: ['rifle', 'pistol'] }, true);

  // Act
  rig.key('KeyE');
  rig.seconds(1);

  // Assert
  assert.deepEqual(rig.weapon.owned(), ['rifle', 'pistol']);
  assert.deepEqual(left(rig), [{ ...NOTHING, weapons: ['scar'] }]);
});

test('Prompt_BagWithNothingUseful_IsNotOffered', async () => {
  // Arrange
  const rig = await start({ ...NOTHING, modules: ['long'] });

  // Act
  rig.weapon.stash.add('long');
  rig.frames(1);

  // Assert
  assert.equal(prompt(rig), null);
});

const move = (rig: Rig, right: number, down: number) => {
  const event = new PointerEvent('pointermove', { bubbles: true });
  Object.defineProperties(event, { movementX: { value: right }, movementY: { value: down } });
  rig.send(event);
  rig.frames(1);
};

/** Ведёт курсор на плитку: сначала в угол, он всегда в одном месте. */
const point = (rig: Rig, suits: (cell: Cell) => boolean) => {
  const { x, y, width, height } = layOut(1, 3).cells.find(suits)!;
  move(rig, -5000, -5000);
  move(rig, 30 + x + width / 2, 30 + y + height / 2);
};

test('KeyE_HeldOverWeaponSwap_DoesNotSwap', async () => {
  // Arrange
  const rig = await start({ ...PACK, weapons: ['scar'] });
  rig.weapon.bags.lifted(0, { ...NOTHING, weapons: ['rifle', 'pistol'] }, true);
  open(rig);

  // Act
  rig.key('KeyE');
  rig.seconds(1);

  // Assert
  assert.deepEqual(rig.weapon.owned(), ['rifle', 'pistol']);
  assert.deepEqual(left(rig), [{ ...NOTHING, weapons: ['scar'] }]);
});

test('KeyE_StillHeld_TakeAllButtonFillsUp', async () => {
  // Arrange
  const rig = await start();
  const held = () => Number(rig.document.querySelector<HTMLElement>('#search .card')!.style.getPropertyValue('--held'));

  // Act
  rig.key('KeyE');
  rig.seconds(0.2);
  const early = held();
  rig.seconds(0.2);
  const later = held();

  // Assert
  assert.ok(early > 0 && early < later && later < 1, `${early} ${later}`);
  assert.deepEqual(left(rig), [PACK]);
});

test('Click_CursorOverModuleWithBareHands_TakesOnlyIt', async () => {
  // Arrange
  const rig = await start();
  open(rig);

  // Act
  point(rig, ({ index }) => index === 2);
  rig.click();
  rig.frames(1);

  // Assert
  assert.deepEqual(belongings(rig), { ...NOTHING, modules: ['suppressor'] });
  assert.equal(rig.document.querySelectorAll('#search .tile.gone').length, 1);
});

test('Click_CursorOverTakeAll_TakesEverythingAndMenuCloses', async () => {
  // Arrange
  const rig = await start();
  open(rig);

  // Act
  point(rig, ({ kind }) => kind === 'all');
  rig.click();
  rig.frames(1);

  // Assert
  assert.deepEqual([belongings(rig), rig.weapon.search.bag], [PACK, null]);
});

test('Click_CursorOverClose_ClosesMenuAndTakesNothing', async () => {
  // Arrange
  const rig = await start();
  open(rig);

  // Act
  point(rig, ({ kind }) => kind === 'close');
  rig.click();

  // Assert
  assert.deepEqual([rig.weapon.search.bag, left(rig)], [null, [PACK]]);
});

test('Click_ArmedPlayerInMenu_DoesNotShoot', async () => {
  // Arrange
  const rig = await start();
  rig.weapon.bags.lifted(0, { ...NOTHING, weapons: ['pistol'] }, true);
  rig.seconds(1);
  open(rig);

  // Act
  rig.click();
  rig.seconds(1);

  // Assert
  assert.equal(rig.shots.length, 0);
  assert.equal(rig.weapon.lookSpeed(), 0);
});

test('Lifted_OtherTakesFromOpenBag_TileGoesEmptyInPlace', async () => {
  // Arrange
  const rig = await start();
  open(rig);

  // Act
  rig.weapon.bags.lifted(7, { ...PACK, modules: [] }, false);
  rig.frames(1);

  // Assert
  assert.deepEqual(left(rig), [{ ...NOTHING, modules: PACK.modules }]);
  assert.equal(rig.document.querySelectorAll('#search .tile.gone').length, 2);
  assert.equal(rig.weapon.search.choice, null);
});

const INTERRUPTIONS: Record<string, (rig: Rig) => void> = {
  WalksAway: (rig) => void Object.assign(rig.game.player, { y: -6 }),
  Aims: (rig) => rig.send(new MouseEvent('mousedown', { button: 2, bubbles: true })),
  GetsIntoCar: (rig) => void Object.assign(rig.game, { mode: 'car' }),
};

for (const [name, act] of Object.entries(INTERRUPTIONS))
  test(`Search_Player${name}_BagIsClosedAndNothingIsLost`, async () => {
    // Arrange
    const rig = await start();
    rig.weapon.bags.lifted(0, { ...NOTHING, weapons: ['pistol'] }, true);
    rig.seconds(1);
    open(rig);

    // Act
    act(rig);
    rig.frames(2);

    // Assert
    assert.deepEqual([rig.weapon.search.bag, left(rig)], [null, [PACK]]);
  });

for (const [guns, small, narrow] of [[2, 12, false], [2, 12, true], [0, 1, false], [1, 0, true], [1, 1, false]] as const)
  test(`LayOut_${guns}GunsAnd${small}Small${narrow ? 'OnNarrowScreen' : ''}_TilesFitAndDoNotOverlap`, () => {
    // Arrange
    const isApart = (a: Cell, b: Cell) => a.x + a.width <= b.x || b.x + b.width <= a.x || a.y + a.height <= b.y || b.y + b.height <= a.y;

    // Act
    const { width, height, cells } = layOut(guns, small, narrow);

    // Assert
    assert.deepEqual(cells.filter(({ kind }) => kind === 'thing').map(({ index }) => index), Array.from({ length: guns + small }, (_, i) => i));
    assert.ok(cells.every((cell) => cell.x >= 0 && cell.y >= 0 && cell.x + cell.width <= width && cell.y + cell.height <= height));
    assert.ok(cells.every((a, i) => cells.slice(i + 1).every((b) => isApart(a, b))));
  });

test('CellAt_FarFromMenu_ChoosesNothing', () => {
  // Arrange
  const layout = layOut(1, 1);

  // Act
  const [inside, outside] = [[60, 60], [-30, 60]].map((point) => cellAt(layout, point));

  // Assert
  assert.deepEqual([inside?.index, outside], [0, null]);
});

test('MatrixOf_PlaneStraightAhead_MiddleIsInTheMiddleOfScreen', () => {
  // Arrange
  const { camera } = createGame();
  const [x, y, z] = camera.matrixWorld.elements.slice(12, 15);
  const plane = { corner: [x - 0.5, y + 0.5, z - 2], right: [0.01, 0, 0], down: [0, -0.01, 0] };

  // Act
  const m = matrixOf(camera, plane, { width: 1600, height: 900 });

  // Assert
  const [across, down, , depth] = [0, 1, 2, 3].map((row) => m[row] * 50 + m[row + 4] * 50 + m[row + 12]);
  assert.deepEqual([across / depth, down / depth].map(Math.round), [800, 450]);
});

/** Оба места заняты, в рюкзаке пистолет-пулемёт. Сервер молчит, пока ему не ответят. */
const startSwap = async () => {
  const rig = await start({ ...NOTHING, weapons: ['mp9'] });
  rig.weapon.bags.lifted(0, { ...NOTHING, weapons: ['rifle', 'scar'] }, true);
  Object.assign(rig.weapon.ammo.scar, { loaded: 3, reserve: 9 });
  const asked: unknown[] = [];
  rig.weapon.bags.askWith((...request) => asked.push(request));
  rig.seconds(1);
  return { rig, asked };
};

test('KeyE_SwapInBattle_AsksToLeaveWeaponFromHandsAndItCanBeTakenBack', async () => {
  // Arrange
  const { rig, asked } = await startSwap();

  // Act
  open(rig);
  rig.weapon.bags.lifted(7, { ...NOTHING, weapons: ['mp9'] }, true, 'scar');
  const [swapped, inside] = [rig.weapon.owned(), left(rig)];
  rig.seconds(1);
  open(rig);
  rig.weapon.bags.lifted(7, { ...NOTHING, weapons: ['scar'] }, true, 'mp9');

  // Assert
  assert.deepEqual(asked, [[7, { ...NOTHING, weapons: ['mp9'] }, 'scar'], [7, { ...NOTHING, weapons: ['scar'] }, 'mp9']]);
  assert.deepEqual([swapped, inside], [['rifle', 'mp9'], [{ ...NOTHING, weapons: ['scar'] }]]);
  assert.deepEqual([rig.weapon.owned(), rig.weapon.ammo.scar], [['rifle', 'scar'], { loaded: 3, reserve: 9 }]);
});

test('Lifted_SomeoneElseTookLeftWeapon_LaterOneComesWithFullMagazine', async () => {
  // Arrange
  const { rig } = await startSwap();
  rig.weapon.bags.lifted(7, { ...NOTHING, weapons: ['mp9'] }, true, 'scar');

  // Act
  rig.weapon.bags.lifted(7, { ...NOTHING, weapons: ['scar'] }, false, 'pistol');
  rig.weapon.bags.lifted(7, { ...NOTHING, weapons: ['pistol'] }, false, 'scar');
  rig.weapon.bags.lifted(7, { ...NOTHING, weapons: ['scar'] }, true, 'mp9');

  // Assert
  assert.equal(rig.weapon.ammo.scar.loaded, rig.weapon.modules.weapon('scar').capacity);
});
