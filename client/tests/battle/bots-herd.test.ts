import assert from 'node:assert/strict';
import { test } from 'node:test';

import { createFighters } from '../../src/battle/bots/fighters.ts';
import { createFlow } from '../../src/battle/bots/flow.ts';
import { createGround } from '../../src/battle/bots/ground.ts';
import { createPaths } from '../../src/battle/bots/paths.ts';
import { createWalk } from '../../src/battle/bots/walk.ts';
import { WEAPONS } from '../../src/weapon/catalog.ts';
import { createYard, createYardGame, describeRound, motion } from '../support/bots-yard.ts';
import type { Bot } from '../../src/battle/bots/bot.ts';
import type { Point } from '../../src/battle/bots/ground.ts';
import type { Pack, ServerMessage } from '../../src/net/protocol.ts';
import type { YardTown } from '../support/bots-yard.ts';

const WALL = [-60, 10, 60, 20];
const YARD = { x: 0, y: 0, radius: 90 };
const lengthOf = (points: Point[]) => points.slice(1).reduce((sum: number, { x, y }, i: number) => sum + Math.hypot(x - points[i].x, y - points[i].y), 0);

const prepared = (town: YardTown) => {
  const ground = createGround(createYardGame(town), YARD);
  while (!ground.ready) ground.prepare();
  return ground;
};

test('Paths_HouseInTheWay_GoesAroundIt', () => {
  // Arrange
  const ground = prepared({ houses: [WALL] });
  const paths = createPaths(ground);
  const [from, to] = [{ x: 0, y: 0 }, { x: 0, y: 40 }];

  // Act
  const ticket = paths.ask(from, to);
  while (!ticket.ready) paths.step(200);

  // Assert
  const way = [from, ...ticket.path!];
  assert.ok(way.slice(1).every((point, i) => ground.isClear(way[i], point)));
  assert.ok(lengthOf(way) > 100 && lengthOf(way) < 170);
});

test('Paths_SpotBehindWater_AnswersThatThereIsNoWay', () => {
  // Arrange
  const ground = prepared({ ponds: [[-300, 10, 300, 30]] });
  const paths = createPaths(ground);

  // Act
  const ticket = paths.ask({ x: 0, y: 0 }, { x: 0, y: 50 });
  while (!ticket.ready) paths.step(200);

  // Assert
  assert.equal(ticket.path, null);
});

test('Flow_HouseInTheWay_KnowsRealDistanceToCircle', () => {
  // Arrange
  const flow = createFlow(prepared({ houses: [WALL] }));
  flow.aim({ x: 0, y: 40, radius: 10 });

  // Act
  for (let i = 0; i < 200; i++) flow.step(500);

  // Assert
  const distance = flow.distance(0, 0)!;
  assert.ok(distance > 100 && distance < 170, `${distance}`);
  assert.ok(flow.path({ x: 0, y: 0 }, () => false)!.length > 1);
});

test('Herd_BotFromAnotherBrowser_ContinuesFromItsPlaceWithoutJump', () => {
  // Arrange
  const yard = createYard();
  yard.run(3);

  // Act
  yard.herd({ id: 4, x: 33, y: -21, weapon: 'rifle', yaw: 1 });
  yard.run(1);

  // Assert
  const steps = yard.sent.lead.map(({ values: [[{ motion: step }]] }) => step);
  assert.ok(Math.hypot(steps[0].x - 33, steps[0].y + 21) < 1);
  assert.ok(steps.slice(1).every((step, i) => Math.hypot(step.x - steps[i].x, step.y - steps[i].y) < 1.2));
  assert.equal(steps[0].weapon, 'rifle');
});

test('Herd_NewList_KeepsKnownWhereTheyAreAndForgetsMissing', () => {
  // Arrange
  const yard = createYard();
  yard.herd({ id: 1, x: 0 }, { id: 2, x: 40 });
  yard.run(4);
  const before = yard.bots.bots.get(1)!.x;

  // Act
  yard.herd({ id: 1, x: -70 }, { id: 3, x: 20 });

  // Assert
  assert.equal(yard.bots.bots.get(1)!.x, before);
  assert.deepEqual([...yard.bots.bots.keys()], [1, 3]);
});

test('Lead_ManyBots_IsOneMessageTenTimesASecond', () => {
  // Arrange
  const yard = createYard();
  yard.herd({ id: 1 }, { id: 2, x: 20 }, { id: 3, x: 40 });

  // Act
  yard.run(5);

  // Assert
  assert.ok(yard.sent.lead.length >= 40 && yard.sent.lead.length <= 51);
  assert.ok(yard.sent.lead.every(({ values: [list] }) => list.length === 3));
});

test('Flight_BotInPlane_FallsThenGlidesThenWalks', () => {
  // Arrange
  const yard = createYard({ round: { phase: 'flight' } });
  yard.herd({ id: 1, mode: 'plane', height: 120 });

  // Act
  yard.run(75);

  // Assert
  const modes = yard.sent.lead.map(({ values: [[step]] }) => step.motion.mode);
  assert.deepEqual(modes.filter((mode, i) => mode !== modes[i - 1]), ['plane', 'fall', 'glide', 'walk']);
});

test('Flight_SecondBattleAfterLongFirst_BotJumpsAgain', () => {
  // Arrange
  const yard = createYard({ round: { phase: 'flight' } });
  yard.herd({ id: 1, mode: 'plane', height: 120 });
  yard.run(75);
  yard.again();
  yard.herd({ id: 2, mode: 'plane', height: 120 });

  // Act
  yard.run(40);

  // Assert
  const modes = yard.sent.lead.map(({ values: [[step]] }) => step.motion.mode);
  assert.deepEqual(modes.filter((mode, i) => mode !== modes[i - 1]), ['plane', 'fall', 'glide', 'walk']);
});

test('Fighters_PlayerRunsInSecondBattle_BotsKnowSpeed', () => {
  // Arrange
  const game = { mode: 'walk', player: { x: 0, y: 0, eyeHeight: 1.72 } };
  const fighters = createFighters(game as Parameters<typeof createFighters>[0], { round: { own: 9, isOut: () => false } });
  const run = (now: number) => {
    game.player.x += 1;
    return fighters.all(new Map(), now)[0].vx;
  };
  run(400_000);
  fighters.receive({ type: 'welcome', people: [] } as unknown as ServerMessage);
  run(1000);

  // Act
  const speed = run(1200);

  // Assert
  assert.equal(Math.round(speed), 5);
});

test('Herd_BotWithFullPackFromAnotherBrowser_KeepsWhatItCollected', () => {
  // Arrange
  const yard = createYard();
  yard.run(2);

  // Act
  yard.herd({ id: 1, weapon: 'rifle', pack: { weapons: ['rifle'], kits: 2, modules: ['dot'] } });

  // Assert
  const { kits, modules } = yard.bots.bots.get(1)!;
  assert.deepEqual([kits, [...modules]], [2, ['dot']]);
});

test('Crate_UnarmedBot_AsksForUsefulThingsAndTakesOnlyWhatServerGave', () => {
  // Arrange
  const crate = { column: 2000, row: 2000, x: 30, y: 30, pack: { weapons: ['pistol', 'scar'], kits: 1, modules: ['dot'] } satisfies Pack };
  const yard = createYard({ crates: [crate], town: { houses: [[-10, 12, 45, 20]] } });
  yard.run(2);
  yard.herd({ id: 1 });

  // Act
  yard.run(40, () => yard.sent.botLift.length || null);
  const { weapon: before } = yard.bots.bots.get(1)!;
  yard.receive({ type: 'lifted', number: 1, by: 1, pack: { weapons: ['scar'], kits: 0, modules: ['dot'] }, left: 'empty' });

  // Assert
  assert.deepEqual(yard.sent.botLift[0].values, [1, { number: 1, pack: { weapons: ['scar'], kits: 1, modules: ['dot'] }, left: 'empty' }]);
  assert.deepEqual([before, yard.bots.bots.get(1)!.weapon], ['empty', 'scar']);
  assert.deepEqual(yard.sent.botPack.map(({ values }) => values), [[1, { weapons: ['scar'], kits: 0, modules: ['dot'] }]]);
});

const duel = (town?: YardTown, extra: Parameters<typeof createYard>[0] = {}) => {
  const yard = createYard({ town, ...extra });
  yard.run(2);
  yard.herd({ id: 1, weapon: 'rifle', x: 0, y: 0, yaw: 0 }, { id: 2, weapon: 'apc9', x: 0, y: 30, yaw: Math.PI });
  return yard;
};

test('Shoot_EnemiesFaceEachOther_FireWithinWeaponRulesAfterReaction', () => {
  // Arrange
  const yard = duel();
  const begun = yard.now;

  // Act
  yard.run(12);

  // Assert
  const shots = yard.sent.botShoot.filter(({ values: [id] }) => id === 1);
  const gaps = shots.slice(1).map(({ at }, i) => at - shots[i].at);
  assert.ok(shots.length > 10);
  assert.ok(shots[0].at - begun > 450);
  assert.ok(Math.min(...gaps) >= WEAPONS.rifle.interval * 1000);
  assert.ok(shots.every(({ values: [, { weapon, rays }] }) => weapon === 'rifle' && rays.length === 1 && [0, 2].includes(rays[0].target)));
});

test('Shoot_HouseBetweenEnemies_NobodyFiresThroughIt', () => {
  // Arrange
  const houses = [[-60, 12, 60, 18]];
  const yard = duel({ houses });
  const ground = prepared({ houses });
  const blind: unknown[] = [];

  // Act
  yard.run(15, () => {
    const [one, two] = [1, 2].map((id) => yard.bots.bots.get(id)!);
    for (const shot of yard.sent.botShoot.splice(0)) if (!ground.sees(one, two)) blind.push(shot);
  });

  // Assert
  assert.deepEqual(blind, []);
});

test('Shoot_ExactRayMeetsWall_HoldsFire', () => {
  // Arrange
  const weapon = { world: { trace: () => ({ surface: 'stone' }) } };
  const yard = duel({}, { weapon });

  // Act
  yard.run(8);

  // Assert
  assert.equal(yard.sent.botShoot.length, 0);
});

test('Shoot_OwnPlayerInView_IsATargetAndHisDeathStopsFire', () => {
  // Arrange
  const health = { state: { value: 100 } };
  const yard = createYard({ town: { mode: 'walk', player: { x: 0, y: 20, eyeHeight: 1.87, yaw: 0 } }, health });
  yard.run(2);
  yard.herd({ id: 1, weapon: 'rifle' });

  // Act
  yard.run(8);
  const targets = yard.sent.botShoot.flatMap(({ values: [, { rays }] }) => rays.map(({ target }) => target));
  health.state.value = 0;
  yard.sent.botShoot.length = 0;
  yard.run(3);

  // Assert
  assert.ok(targets.includes(yard.own));
  assert.equal(yard.sent.botShoot.length, 0);
});

test('Gathering_ArmedEnemiesNearby_DoNotFire', () => {
  // Arrange
  const yard = duel({}, { round: { phase: 'gathering' } });

  // Act
  yard.run(6);

  // Assert
  assert.equal(yard.sent.botShoot.length, 0);
});

test('Died_LedBot_IsNoLongerLed', () => {
  // Arrange
  const yard = duel();

  // Act
  yard.receive({ type: 'died', id: 1, by: 2, weapon: 'apc9' });
  yard.receive({ type: 'snapshot', time: yard.now, neighbors: [{ id: 2, health: 40, stars: 0, motion: motion({ y: 30 }) }] });

  // Assert
  assert.deepEqual([...yard.bots.bots.values()].map(({ id, health }) => [id, health]), [[2, 40]]);
});

test('Zone_BotOutsideCircle_RunsInsideAroundHouse', () => {
  // Arrange
  const circle = { x: 0, y: 60, radius: 25 };
  const yard = createYard({ town: { houses: [WALL] }, round: describeRound({ zone: { stage: 2, from: YARD, to: circle, since: 0, until: 1500, harm: 5 } }) });
  yard.herd({ id: 1, weapon: 'rifle' });

  // Act
  yard.run(45);

  // Assert
  const { x, y } = yard.bots.bots.get(1)!;
  assert.ok(Math.hypot(x - circle.x, y - circle.y) < circle.radius);
});

test('Follow_CornerInsideTurn_ReachesEndWithoutGettingStuck', () => {
  // Arrange
  const ground = prepared({ houses: [[-40, 3, 0, 40]] });
  const walk = createWalk({ ground, slide: (x: number, y: number, toX: number, toY: number) => (ground.isClear({ x, y }, { x: toX, y: toY }) ? [toX, toY] : [x, y]), cars: () => [] });
  const end = { x: -30, y: 45 };
  const bot = { x: 6, y: -20, height: 0.15, yaw: 0, side: 1, stuck: 0, path: [{ x: 2.25, y: 42.75 }, end] } as unknown as Bot;
  let worst = 0;

  // Act
  for (let i = 0; i < 60 * 40 && bot.path.length; i++) {
    walk.follow(bot, 5, 1 / 60);
    worst = Math.max(worst, bot.stuck);
  }

  // Assert
  assert.ok(Math.hypot(bot.x - end.x, bot.y - end.y) < 1.1);
  assert.ok(worst < 0.5);
});

test('Paths_ArchThroughHouse_GoesThroughUnlessItIsFenced', () => {
  // Arrange
  const arch = { w: 3.6, path: [5, 10, 5, 20] };
  const fence = Object.assign([0, 15, 10, 15, 2], { isFence: true });
  const roads = [[], [fence]].map((fences) => {
    const game = createYardGame({ houses: [WALL] });
    const { segs } = game;
    const ground = createGround({ ...game, city: { passages: [arch] }, segs: (tile: number) => [...segs(tile), ...fences] } as unknown as Parameters<typeof createGround>[0], YARD);
    while (!ground.ready) ground.prepare();
    return createPaths(ground);
  });

  // Act
  const lengths = roads.map((paths) => {
    const ticket = paths.ask({ x: 5, y: 0 }, { x: 5, y: 40 });
    while (!ticket.ready) paths.step(200);
    return lengthOf([{ x: 5, y: 0 }, ...ticket.path!]);
  });

  // Assert
  assert.ok(lengths[0] < 45);
  assert.ok(lengths[1] > 100);
});
