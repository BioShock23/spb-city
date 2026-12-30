import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';

import { createRams } from '../../src/net/rams.ts';
import type { Game } from '../../src/engine/page/boot/startup/game-object.ts';
import type { ForeignCar } from '../../src/car/crash.ts';
import type { Wreck } from '../../src/car/wrecks.ts';
import type { Rams } from '../../src/net/rams.ts';
import type { Ram, Rammed } from '../../src/net/protocol.ts';

const PATROL = 21;
const STRANGER = 7;
const near = (actual: number, expected: number) => assert.ok(Math.abs(actual - expected) < 1e-9, `${actual} вместо ${expected}`);

let time: number;
let game: Game;
let log: { sent: Ram[]; nudged: unknown[][]; shoved: unknown[][]; crashes: number[] };
let rams: Rams;
let patrol: Wreck;

const foreign = (officer = 0) => ({ remote: { target: STRANGER, officer } }) as ForeignCar;
const push = (x: number, y = 0, spin = 0) => ({ x, y, spin });
const blow = (overrides: object = {}) => ({ by: STRANGER, car: 0, officer: 0, x: 0, y: 6.5, spin: 1, ...overrides }) as Rammed;

beforeEach(() => {
  time = 1000;
  patrol = {} as Wreck;
  log = { sent: [], nudged: [], shoved: [], crashes: [] };
  game = { mode: 'car', carState: { x: 0, y: 0, a: 0, speed: 3, sideSpeed: 0, w: 0, rollSpeed: 0 } } as unknown as Game;
  rams = createRams({
    game,
    crash: { crunch() {}, shove: (...args: unknown[]) => log.shoved.push(args) },
    health: { crash: (strength: number) => log.crashes.push(strength) },
    numberOf: (body) => (body === patrol ? PATROL : undefined),
    bodyOf: (number: number) => (number === PATROL ? patrol : undefined),
    nudge: (...args: unknown[]) => log.nudged.push(args),
    send: (ram) => log.sent.push(ram),
    clock: () => time,
  });
});

test('Step_SeveralContactsInFrame_TellsOneSummedBlow', () => {
  // Arrange
  rams.struck(null, foreign(), push(3, 1, 0.5));
  rams.struck(null, foreign(), push(2, 1, 0.25));

  // Act
  rams.step();
  rams.step();

  // Assert
  assert.deepEqual(log.sent, [{ car: 0, target: STRANGER, officer: 0, x: 5, y: 2, spin: 0.75 }]);
  assert.equal(log.nudged.length, 2);
});

test('Struck_PassingCarOfOwnTraffic_IsNotTold', () => {
  // Arrange
  const wreck = {} as Wreck;

  // Act
  rams.struck(wreck, foreign(), push(9));
  rams.step();

  // Assert
  assert.deepEqual([log.sent, log.nudged], [[], []]);
});

test('Receive_BlowNotNoticedHere_ShovesAndHurtsPlayer', () => {
  // Act
  rams.receive(blow());

  // Assert
  near(game.carState.speed, 9.5);
  near(game.carState.w, 1);
  near(log.crashes[0], 10);
  assert.ok(rams.settled(null, foreign()));
});

test('Receive_BlowAlreadyNoticedHere_IsIgnoredUntilNextOne', () => {
  // Arrange
  rams.struck(null, foreign(), push(4));

  // Act
  rams.receive(blow());
  const [after] = [game.carState.speed];
  time += 400;
  rams.receive(blow());

  // Assert
  assert.equal(after, 3);
  near(game.carState.speed, 9.5);
});

test('Receive_BlowToPatrolCar_MovesPatrolNotPlayer', () => {
  // Act
  rams.receive(blow({ officer: PATROL }));
  rams.receive(blow({ officer: 99 }));

  // Assert
  assert.deepEqual(log.shoved, [[patrol, { x: 0, y: 6.5, spin: 1 }]]);
  assert.equal(game.carState.speed, 3);
  assert.ok(rams.settled(patrol, foreign()) && !rams.settled(null, foreign()));
});

test('Receive_PlayerLeftCar_NothingHappens', () => {
  // Arrange
  (game as { mode: string }).mode = 'walk';

  // Act
  rams.receive(blow());

  // Assert
  assert.equal(game.carState.speed, 3);
  assert.deepEqual(log.crashes, []);
});
