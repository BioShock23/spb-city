// @ts-nocheck
import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';

import { createRams } from '../../src/net/rams.ts';

const PATROL = 21;
const STRANGER = 7;
const near = (actual: number, expected: number) => assert.ok(Math.abs(actual - expected) < 1e-9, `${actual} вместо ${expected}`);

let time: number;
let game;
let log;
let rams;
let patrol;

const foreign = (officer = 0) => ({ remote: { target: STRANGER, officer } });
const push = (x: number, y = 0, spin = 0) => ({ x, y, spin });
const blow = (overrides = {}) => ({ by: STRANGER, car: 0, officer: 0, x: 0, y: 6.5, spin: 1, ...overrides });

beforeEach(() => {
  time = 1000;
  patrol = {};
  log = { sent: [], nudged: [], shoved: [], crashes: [] };
  game = { mode: 'car', carState: { x: 0, y: 0, a: 0, speed: 3, sideSpeed: 0, w: 0, rollSpeed: 0 } };
  rams = createRams({
    game,
    crash: { crunch() {}, shove: (...args) => log.shoved.push(args) },
    health: { crash: (strength) => log.crashes.push(strength) },
    numberOf: (body) => (body === patrol ? PATROL : undefined),
    bodyOf: (number: number) => (number === PATROL ? patrol : undefined),
    nudge: (...args) => log.nudged.push(args),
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
  const wreck = {};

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
  game.mode = 'walk';

  // Act
  rams.receive(blow());

  // Assert
  assert.equal(game.carState.speed, 3);
  assert.deepEqual(log.crashes, []);
});
