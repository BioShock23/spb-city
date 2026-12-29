// @ts-nocheck
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { startLoot } from '../../src/battle/loot/index.ts';
import { surfaceBelow } from '../../src/battle/loot/surface.ts';
import { createKits } from '../../src/weapon/crates/kits.ts';
import { createGame } from '../support/game.ts';
import { createWorld } from '../support/world.ts';

const OWN = 1;
const BAG = { number: 3, weapon: 'rifle', x: 0, y: 5, height: 0, by: 0 };

const createStand = ({ value = 40, kits = 1, phase = 'fight', overrides } = {}) => {
  const { document } = createWorld();
  const sent = [];
  const game = createGame({ roofWalker: { surfaceHeight: () => -1 }, ...overrides });
  const lying = new Map();
  const weapon = {
    shots: 0,
    kits: createKits(),
    calm: false,
    access: null,
    keepCalm: (on: boolean) => (weapon.calm = on),
    allowLoot: (access) => (weapon.access = access),
    reset: () => sent.push(['reset']),
    bags: {
      all: () => [...lying.values()],
      has: (number) => lying.has(number),
      add: (bag) => lying.set(bag.number, bag),
      empty: (number, own) => lying.delete(number) && sent.push(['empty', number, own]),
      askWith: (ask) => (weapon.lift = ask),
    },
  };
  for (let i = 0; i < kits; i++) weapon.kits.add();
  const health = { state: { value }, heal: (left: number) => (health.state.value = left), reset: () => (health.state.value = 100), protect: (on) => (health.safe = on) };
  const link = { ready: true, heal: (amount) => sent.push(['heal', amount]), lift: (number) => sent.push(['lift', number]) };
  const round = { phase, tight: false };
  const loot = startLoot(game, { round, net: { link, peers: { own: OWN } }, weapon, health });
  const advance = (seconds: number) => {
    for (let i = 0; i < Math.round(seconds * 10); i++) loot.step(i, 0.1);
  };
  const press = () => document.body.dispatchEvent(new KeyboardEvent('keydown', { code: 'Digit4', bubbles: true }));
  const isHealing = () => !document.querySelector('#cure').hidden;
  return { document, game, weapon, health, link, round, loot, sent, advance, press, isHealing };
};

test('Key_WoundedWithMedkit_HealsInThreeSeconds', () => {
  // Arrange
  const stand = createStand();

  // Act
  stand.press();
  stand.advance(2.8);
  const early = [...stand.sent];
  const calm = stand.weapon.calm;
  stand.advance(0.4);
  stand.loot.receive({ type: 'healed', left: 90 });

  // Assert
  assert.deepEqual([early, calm], [[], true]);
  assert.deepEqual([stand.sent, stand.weapon.kits.count, stand.health.state.value], [[['heal', 50]], 0, 90]);
  assert.deepEqual([stand.weapon.calm, stand.isHealing()], [false, false]);
});

for (const [name, options] of [['FullHealth', { value: 100 }], ['NoMedkits', { kits: 0 }], ['Dead', { value: 0 }], ['Gathering', { phase: 'gathering' }], ['InCar', { overrides: { mode: 'car' } }]])
  test(`Key_${name}_DoesNotStart`, () => {
    // Arrange
    const stand = createStand(options);

    // Act
    stand.press();
    stand.advance(4);

    // Assert
    assert.deepEqual([stand.sent, stand.weapon.kits.count], [[], options.kits ?? 1]);
  });

for (const [name, interrupt] of [
  ['Shot', ({ weapon }) => weapon.shots++],
  ['GotInCar', ({ game }) => (game.mode = 'car')],
  ['SecondPress', ({ press }) => press()],
  ['Death', ({ health }) => (health.state.value = 0)],
])
  test(`Step_${name}WhileHealing_StopsAndKeepsMedkit`, () => {
    // Arrange
    const stand = createStand();
    stand.press();
    stand.advance(2);

    // Act
    interrupt(stand);
    stand.advance(3);

    // Assert
    assert.deepEqual([stand.sent, stand.weapon.kits.count, stand.isHealing()], [[], 1, false]);
  });

test('Step_WoundedWhileHealing_GoesOn', () => {
  // Arrange
  const stand = createStand();
  stand.press();
  stand.advance(2);

  // Act
  stand.health.state.value = 20;
  stand.advance(1.2);

  // Assert
  assert.deepEqual(stand.sent, [['heal', 50]]);
});

for (const [name, options, healing, offered] of [['Wounded', {}, false, true], ['Healthy', { value: 100 }, false, false], ['WithoutMedkit', { kits: 0 }, false, false], ['AlreadyHealing', {}, true, false]])
  test(`Offer_${name}_${offered ? 'Shown' : 'Hidden'}`, () => {
    // Arrange
    const stand = createStand(options);
    if (healing) stand.press();

    // Act
    stand.advance(0.2);

    // Assert
    assert.equal(stand.weapon.kits.offered, offered);
  });

for (const [name, options, shown] of [['Wounded', {}, true], ['Healthy', { value: 100 }, false], ['WithoutMedkit', { kits: 0 }, false]])
  test(`Button_${name}_ShownIs${shown}`, () => {
    // Arrange
    const stand = createStand(options);

    // Act
    stand.advance(0.1);

    // Assert
    assert.equal(stand.document.querySelector('#cureb').classList.contains('on'), shown);
  });

for (const [phase, open, shown] of [['gathering', false, false], ['flight', true, true], ['fight', true, true], ['over', false, true]])
  test(`Round_${phase}_OpenIs${open}AndPlayerSafeIs${!open}`, () => {
    // Arrange
    const stand = createStand();

    // Act
    stand.round.phase = phase;
    stand.loot.receive({ type: 'round' });

    // Assert
    assert.deepEqual([stand.weapon.access, stand.health.safe], [{ shown, open, yards: false }, !open]);
  });

test('Start_ServerHasNotAnswered_CratesAreClosed', () => {
  // Arrange
  const phase = null;

  // Act
  const { weapon } = createStand({ phase });

  // Assert
  assert.deepEqual(weapon.access, { shown: false, open: false, yards: false });
});

test('Bags_LieThenTaken_AppearAndGoToWinner', () => {
  // Arrange
  const stand = createStand();
  const tell = (...bags) => stand.loot.receive({ type: 'bags', bags });
  tell(BAG, { ...BAG, number: 4 }, { ...BAG, number: 5, weapon: 'empty' });
  const lying = stand.weapon.bags.all().map(({ number }) => number);

  // Act
  tell({ ...BAG, by: OWN }, { ...BAG, number: 4, by: 9 });
  tell({ ...BAG, by: OWN });

  // Assert
  assert.deepEqual(lying, [3, 4]);
  assert.deepEqual([stand.sent, stand.weapon.bags.all()], [[['empty', 3, true], ['empty', 4, false]], []]);
});

test('Lift_LinkIsReady_AsksServer', () => {
  // Arrange
  const stand = createStand();

  // Act
  const asked = stand.weapon.lift(3);
  stand.link.ready = false;
  const lost = stand.weapon.lift(3);

  // Assert
  assert.deepEqual([asked, lost, stand.sent], [true, false, [['lift', 3]]]);
});

test('Step_BagDroppedFromSky_LiesOnGround', () => {
  // Arrange
  const stand = createStand();
  stand.loot.receive({ type: 'bags', bags: [{ ...BAG, height: 80 }] });

  // Act
  stand.advance(0.1);

  // Assert
  assert.equal(stand.weapon.bags.all()[0].height, 0);
});

for (const [name, height, roof, expected] of [['AboveRoof', 60, 20, 20], ['OnRoof', 20.2, 20.4, 20.4], ['UnderRoof', 0.2, 20, 0]])
  test(`SurfaceBelow_${name}_Is${expected}`, () => {
    // Arrange
    const game = createGame({ roofWalker: { surfaceHeight: () => roof } });

    // Act
    const surface = surfaceBelow(game, { x: 0, y: 0, height });

    // Assert
    assert.equal(surface, expected);
  });

test('Welcome_NewBattle_ForgetsPreviousOne', () => {
  // Arrange
  const stand = createStand({ phase: null });
  stand.press();

  // Act
  stand.loot.receive({ type: 'welcome', id: OWN });

  // Assert
  assert.deepEqual([stand.sent, stand.health.state.value, stand.health.safe], [[['reset']], 100, true]);
});
