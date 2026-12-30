import assert from 'node:assert/strict';
import { test } from 'node:test';

import { startLoot } from '../../src/battle/loot/index.ts';
import { surfaceBelow } from '../../src/battle/loot/surface.ts';
import { createKits } from '../../src/weapon/crates/kits.ts';
import { createGame } from '../support/game.ts';
import { createWorld } from '../support/world.ts';
import type { Bag, Pack, Phase, ServerMessage, Weapon } from '../../src/net/protocol.ts';
import type { LyingBag } from '../../src/weapon/bags.ts';
import type { LootAccess } from '../../src/weapon/loot.ts';

interface StandOptions {
  /** здоровье */
  value?: number;
  /** сколько аптечек с собой */
  kits?: number;
  phase?: Phase | null;
  overrides?: object;
}

type LootParts = Parameters<typeof startLoot>[1];
type Loot = Required<ReturnType<typeof startLoot>>;

/** оружие и что с ним сделала добыча */
interface WeaponDouble {
  shots: number;
  kits: ReturnType<typeof createKits>;
  calm: boolean;
  access: LootAccess | null;
  keepCalm: (on: boolean) => void;
  allowLoot: (access: LootAccess) => void;
  reset: () => void;
  bags: {
    all: () => LyingBag[];
    add: (bag: LyingBag) => void;
    lifted: (number: number, pack: Pack, own: boolean, left: Weapon) => unknown;
    askWith: (ask: WeaponDouble['lift']) => void;
  };
  lift: (number: number, pack: Pack, left: Weapon) => unknown;
  carried: string[];
  found: string[];
}

interface HealthDouble {
  state: { value: number };
  heal: (left: number) => void;
  reset: () => void;
  protect: (on: boolean) => void;
  /** игрока нельзя ранить */
  safe?: boolean;
}

const OWN = 1;
const PACK: Pack = { weapons: ['rifle'], kits: 1, modules: ['dot'] };
const BAG: Bag = { number: 3, pack: PACK, x: 0, y: 5, height: 0 };

const createStand = ({ value = 40, kits = 1, phase = 'fight', overrides }: StandOptions = {}) => {
  const { document } = createWorld();
  const sent: unknown[][] = [];
  const game = createGame({ roofWalker: { surfaceHeight: () => -1 }, ...overrides });
  const lying = new Map<number, LyingBag>();
  const weapon = {
    shots: 0,
    kits: createKits(),
    calm: false,
    access: null,
    keepCalm: (on: boolean) => (weapon.calm = on),
    allowLoot: (access: LootAccess) => (weapon.access = access),
    reset: () => sent.push(['reset']),
    carried: [],
    found: [],
    owned: () => weapon.carried,
    stash: { found: () => weapon.found },
    bags: {
      all: () => [...lying.values()],
      add: (bag: LyingBag) => lying.set(bag.number, bag),
      lifted: (number: number, pack: Pack, own: boolean, left: Weapon) => sent.push(['lifted', number, pack, own, left]),
      askWith: (ask: WeaponDouble['lift']) => (weapon.lift = ask),
    },
  } as unknown as WeaponDouble;
  for (let i = 0; i < kits; i++) weapon.kits.add();
  const health: HealthDouble = { state: { value }, heal: (left: number) => (health.state.value = left), reset: () => (health.state.value = 100), protect: (on: boolean) => (health.safe = on) };
  const link = { ready: true, heal: (amount: number) => sent.push(['heal', amount]), lift: (number: number, pack: Pack, left: Weapon) => sent.push(['lift', number, pack, left]), pack: (pack: Pack) => told.push(pack) };
  const told: Pack[] = [];
  const round = { phase };
  const loot = startLoot(game, { round, net: { link: link as unknown as LootParts['net']['link'], peers: { own: OWN } }, weapon: weapon as unknown as LootParts['weapon'], health: health as LootParts['health'] }) as Loot;
  const advance = (seconds: number) => {
    for (let i = 0; i < Math.round(seconds * 10); i++) loot.step(i, 0.1);
  };
  const press = () => document.body.dispatchEvent(new KeyboardEvent('keydown', { code: 'Digit4', bubbles: true }));
  const isHealing = () => !document.querySelector<HTMLElement>('#cure')!.hidden;
  return { told, document, game, weapon, health, link, round, loot, sent, advance, press, isHealing };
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
  stand.loot.receive({ type: 'healed', left: 90 } as ServerMessage);

  // Assert
  assert.deepEqual([early, calm], [[], true]);
  assert.deepEqual([stand.sent, stand.weapon.kits.count, stand.health.state.value], [[['heal', 50]], 0, 90]);
  assert.deepEqual([stand.weapon.calm, stand.isHealing()], [false, false]);
});

for (const [name, options] of [['FullHealth', { value: 100 }], ['NoMedkits', { kits: 0 }], ['Dead', { value: 0 }], ['Gathering', { phase: 'gathering' }], ['InCar', { overrides: { mode: 'car' } }]] as [name: string, options: StandOptions][])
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
] as [name: string, interrupt: (stand: ReturnType<typeof createStand>) => void][])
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

for (const [name, options, healing, offered] of [['Wounded', {}, false, true], ['Healthy', { value: 100 }, false, false], ['WithoutMedkit', { kits: 0 }, false, false], ['AlreadyHealing', {}, true, false]] as [string, StandOptions, boolean, boolean][])
  test(`Offer_${name}_${offered ? 'Shown' : 'Hidden'}`, () => {
    // Arrange
    const stand = createStand(options);
    if (healing) stand.press();

    // Act
    stand.advance(0.2);

    // Assert
    assert.equal(stand.weapon.kits.offered, offered);
  });

for (const [name, options, shown] of [['Wounded', {}, true], ['Healthy', { value: 100 }, false], ['WithoutMedkit', { kits: 0 }, false]] as [string, StandOptions, boolean][])
  test(`Button_${name}_ShownIs${shown}`, () => {
    // Arrange
    const stand = createStand(options);

    // Act
    stand.advance(0.1);

    // Assert
    assert.equal(stand.document.querySelector('#cureb')!.classList.contains('on'), shown);
  });

for (const [phase, open, shown] of [['gathering', false, false], ['flight', true, true], ['fight', true, true], ['over', false, true]] as [Phase, boolean, boolean][])
  test(`Round_${phase}_OpenIs${open}AndPlayerSafeIs${!open}`, () => {
    // Arrange
    const stand = createStand();

    // Act
    stand.round.phase = phase;
    stand.loot.receive({ type: 'round' } as ServerMessage);

    // Assert
    assert.deepEqual([stand.weapon.access, stand.health.safe], [{ shown, open }, !open]);
  });

test('Start_ServerHasNotAnswered_CratesAreClosed', () => {
  // Arrange
  const phase = null;

  // Act
  const { weapon } = createStand({ phase });

  // Assert
  assert.deepEqual(weapon.access, { shown: false, open: false });
});

test('Bags_LieThenTaken_AppearAndTellWhoGotWhat', () => {
  // Arrange
  const stand = createStand();
  stand.loot.receive({ type: 'bags', bags: [BAG, { ...BAG, number: 4 }] });

  // Act
  for (const [number, by] of [[3, OWN], [4, 9]]) stand.loot.receive({ type: 'lifted', number, by, pack: PACK, left: 'mp9' });

  // Assert
  assert.deepEqual(stand.weapon.bags.all().map(({ number }) => number), [3, 4]);
  assert.deepEqual(stand.sent, [['lifted', 3, PACK, true, 'mp9'], ['lifted', 4, PACK, false, 'mp9']]);
});

test('Lift_LinkIsReady_AsksServer', () => {
  // Arrange
  const stand = createStand();

  // Act
  const asked = stand.weapon.lift(3, PACK, 'mp9');
  stand.link.ready = false;
  const lost = stand.weapon.lift(3, PACK, 'mp9');

  // Assert
  assert.deepEqual([asked, lost, stand.sent], [true, false, [['lift', 3, PACK, 'mp9']]]);
});

test('Step_BelongingsChange_ServerIsToldOnce', () => {
  // Arrange
  const stand = createStand({ kits: 0 });
  stand.advance(0.3);
  const before = stand.told.length;

  // Act
  Object.assign(stand.weapon, { carried: ['rifle'], found: ['dot'] });
  stand.weapon.kits.add();
  stand.advance(0.3);

  // Assert
  assert.deepEqual([before, stand.told], [0, [PACK]]);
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

for (const [name, height, roof, expected] of [['AboveRoof', 60, 20, 20], ['OnRoof', 20.2, 20.4, 20.4], ['UnderRoof', 0.2, 20, 0]] as [string, number, number, number][])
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
  stand.loot.receive({ type: 'welcome', id: OWN } as ServerMessage);

  // Assert
  assert.deepEqual([stand.sent, stand.health.state.value, stand.health.safe], [[['reset']], 100, true]);
});

test('Welcome_SameBattleAfterLostLink_KeepsThingsAndTellsPackAgain', () => {
  // Arrange
  const stand = createStand();
  stand.weapon.carried = ['rifle'];
  stand.advance(0.1);
  const before = stand.told.length;

  // Act
  stand.loot.receive({ type: 'welcome', id: OWN, back: true } as ServerMessage);
  stand.advance(0.1);

  // Assert
  assert.deepEqual([stand.sent, stand.health.state.value, before, stand.told.length], [[], 40, 1, 2]);
});
