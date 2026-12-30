import assert from 'node:assert/strict';
import { test } from 'node:test';

import type { HookLinks } from '../src/engine-hooks.ts';
import { createHooks } from '../src/engine-hooks.ts';

type HooksOptions = Parameters<typeof createHooks>[0];
type Call = (...args: unknown[]) => unknown;

/** те же ответы, но без требований к аргументам: тесты подают только нужное */
interface LooseHooks {
  start: Call;
  showCrowd: Call;
  offerLook: (look: (dx: number, dy: number) => void) => void;
  car: { drive: Call; heading: Call; inside: unknown; follow: unknown; pitch: unknown; bodyPitch: unknown; bodyRoll: unknown };
  crash: { connect: Call; strike: Call; block: Call; crunch: Call; self: unknown; version: unknown };
  player: { view: Call; lookSpeed: Call; walkSpeed: Call; boost: Call; running: Call; carry: Call; jump: Call; pace: unknown; lowered: unknown };
  police: { wanted: unknown };
}

const createParts = (log: unknown[]) => {
  const record = (name: string, answer?: unknown) => (...args: unknown[]) => {
    log.push([name, ...args]);
    return answer;
  };
  return {
    drawWorld: record('drawWorld'),
    car: { drive: record('drive', 0.2), inside: false, follow: 0.5, pitch: -0.13, state: { pitch: 0.01, roll: 0.02 } },
    crash: { connect: record('connect'), crunch: record('crunch'), strike: record('strike', [1, 2, 3]), block: record('block', [4, 5]), self: 'своя', version: 7 },
    health: { crash: record('hurt'), land: record('land') },
    police: { state: { level: 2 }, drawMap: record('drawMap') },
    weapon: { view: record('view', [1, 2, 3]), lookSpeed: () => 0.7, walkSpeed: () => 0.6, running: () => false, boost: () => 1.2 },
  };
};

const createStarted = (log: unknown[] = []) => {
  const parts = createParts(log);
  const hooks = createHooks({ prepare() {}, start: () => parts } as unknown as HooksOptions) as unknown as LooseHooks;
  hooks.start({});
  return hooks;
};

test('Call_BeforeGameIsReady_AnswersCalmly', () => {
  // Arrange
  const hooks = createHooks({ prepare() {}, start() {} } as unknown as HooksOptions) as unknown as LooseHooks;

  // Act
  const answers = {
    turn: hooks.car.drive({}, 0.016, {}),
    heading: hooks.car.heading({ a: 0.4 }),
    strike: hooks.crash.strike(),
    block: hooks.crash.block(1, 2),
    version: hooks.crash.version,
    self: hooks.crash.self,
    view: hooks.player.view(0.1, 0.2, 0.3),
    speeds: [hooks.player.lookSpeed(), hooks.player.walkSpeed(), hooks.player.boost()],
    running: hooks.player.running(true, 1),
    legs: [hooks.player.carry(0.016, {}), hooks.player.pace, hooks.player.lowered, hooks.player.jump()],
    wanted: hooks.police.wanted,
  };

  // Assert
  assert.deepEqual(answers, { turn: 0, heading: 0, strike: null, block: null, version: 0, self: null, view: [0.1, 0.2, 0.3], speeds: [1, 1, 1], running: true, legs: [null, 1, 0, true], wanted: false });
});

test('Create_Always_PreparesPageBeforeEngine', () => {
  // Arrange
  const log: unknown[] = [];

  // Act
  createHooks({ prepare: () => log.push('prepare'), start: () => log.push('start') } as unknown as HooksOptions);

  // Assert
  assert.deepEqual(log, ['prepare']);
});

test('Start_WorldConnectedEarlier_PassesWorldToCrash', () => {
  // Arrange
  const log: unknown[] = [];
  const world = { game: 1 };
  const hooks = createHooks({ prepare() {}, start: () => createParts(log) } as unknown as HooksOptions) as unknown as LooseHooks;
  hooks.crash.connect(world);

  // Act
  hooks.start({});

  // Assert
  assert.deepEqual(log, [['connect', world]]);
});

test('Start_CrowdAndLookOfferedAnyTime_ReachGame', () => {
  // Arrange
  const looked: number[][] = [];
  let engine!: HookLinks;
  const hooks = createHooks({ prepare() {}, start: (game: unknown, given: HookLinks) => (engine = given) && createParts([]) } as unknown as HooksOptions) as unknown as LooseHooks;
  hooks.offerLook((dx, dy) => looked.push([dx, dy]));
  hooks.start({});

  // Act
  hooks.showCrowd(['прохожий']);
  engine.look(3, 4);

  // Assert
  assert.deepEqual([engine.crowd(), looked], [['прохожий'], [[3, 4]]]);
});

test('ShowCrowd_Always_ReturnsSameMenToEngine', () => {
  // Arrange
  const hooks = createStarted();
  const men = [{}];

  // Act
  const drawn = hooks.showCrowd(men);

  // Assert
  assert.equal(drawn, men);
});

test('Crunch_OwnCar_SoundsAndHurtsDriver', () => {
  // Arrange
  const log: unknown[] = [];
  const hooks = createStarted(log);

  // Act
  hooks.crash.crunch(1, 2, 9);

  // Assert
  assert.deepEqual(log, [['crunch', 1, 2, 9], ['hurt', 9]]);
});

test('Call_GameIsReady_ReachesParts', () => {
  // Arrange
  const hooks = createStarted();

  // Act
  const answers = [hooks.car.drive(), hooks.car.inside, hooks.car.follow, hooks.car.pitch, hooks.car.bodyPitch, hooks.car.bodyRoll, hooks.crash.strike(), hooks.crash.block(), hooks.crash.self, hooks.crash.version, hooks.player.view(), hooks.player.lookSpeed(), hooks.player.walkSpeed(), hooks.player.running(true, 1), hooks.player.boost(), hooks.police.wanted];

  // Assert
  assert.deepEqual(answers, [0.2, false, 0.5, -0.13, 0.01, 0.02, [1, 2, 3], [4, 5], 'своя', 7, [1, 2, 3], 0.7, 0.6, false, 1.2, true]);
});

test('Running_WhileSliding_KeepsWeaponFromRunPose', () => {
  // Arrange
  const asked: unknown[] = [];
  const parts = { ...createParts([]), footwork: { run: () => false }, weapon: { running: (wanted: unknown) => asked.push(wanted) && wanted } };
  const hooks = createHooks({ prepare() {}, start: () => parts } as unknown as HooksOptions) as unknown as LooseHooks;
  hooks.start({});

  // Act
  const running = hooks.player.running(true, 1);

  // Assert
  assert.deepEqual([running, asked], [false, [false]]);
});
