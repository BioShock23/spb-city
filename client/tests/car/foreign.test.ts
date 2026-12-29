// @ts-nocheck
import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';

import { createStreet } from '../support/car-street.ts';
import { createGame } from '../support/game.ts';
import { startCrash } from '../support/subjects/car-crash.ts';
import { createWorld } from '../support/world.ts';

let clock;
let game;
let crash;
let told;
let settled: boolean;

const stranger = (overrides = {}) => ({ x: 0, y: 4.4, z: -0.15, yaw: 0, on: 1, vx: 0, vy: 0, w: 0, mass: 1, remote: { target: 7, officer: 0 }, ...overrides });
const ram = (ref, speed: number) => crash.strike({ x: 0, y: 0, a: 0, w: 0, rollSpeed: 0 }, ref, 0, speed, 0, -1, 0, 2.2);

beforeEach(async () => {
  ({ clock } = createWorld());
  game = createGame();
  told = [];
  settled = false;
  const foreign = { settled: () => settled, struck: (body, ref, push) => told.push({ body, ref, push }) };
  crash = await startCrash(game, { people: null, createCrashSound: () => null, foreign: () => foreign });
  createStreet(game, { crash });
});

test('Strike_CarOfOtherPlayer_SharesSpeedAndTellsOwner', () => {
  // Arrange
  const car = stranger();
  game.still.push(car);

  // Act
  const [, vy, hit] = ram(car, 10);

  // Assert
  assert.equal(hit, 10);
  assert.ok(Math.abs(vy - 3.5) < 1e-9 && Math.abs(told[0].push.y - 6.5) < 1e-9);
  assert.equal(told[0].body, null);
  assert.deepEqual(crash.bodies, []);
});

test('Strike_CarOfOtherPlayerDrivingAway_LeavesBothAlone', () => {
  // Act
  const result = ram(stranger({ vy: 12 }), 10);

  // Assert
  assert.deepEqual(result, [0, 10, 0]);
  assert.deepEqual(told, []);
});

test('Strike_BlowAlreadyToldByOwner_IsNotCountedTwice', () => {
  // Arrange
  settled = true;

  // Act
  const result = ram(stranger(), 10);

  // Assert
  assert.deepEqual(result, [0, 10, 0]);
  assert.deepEqual(told, []);
});

test('Step_OwnBodyHitsCarOfOtherPlayer_BouncesAndTellsOwner', () => {
  // Arrange
  const car = stranger({ y: 6 });
  const body = { on: 1, x: 0, y: 0, z: -0.15, yaw: 0, vx: 0, vy: 14, w: 0, mass: 1.15, bodySway: [0, 0, 0, 0, 0, 0], damage: 0, smoke: 0, awake: true, body: true, grip: 0 };
  game.still.push(car, body);
  crash.bodies.push(body);

  // Act
  for (let i = 0; i < 30; i++) {
    clock.frame();
    crash.step();
  }

  // Assert
  assert.ok(body.vy < 10 && body.damage > 10);
  assert.ok(told[0].body === body && told[0].push.y > 5);
  assert.equal(car.y, 6);
});

test('Shove_StandingBody_StartsMoving', () => {
  // Arrange
  const body = { x: 0, y: 0, z: 0, yaw: 0, vx: 0, vy: 0, w: 0, bodySway: [0, 0, 0, 0, 0, 0], damage: 0, awake: false };

  // Act
  crash.shove(body, { x: 0, y: 6.5, spin: 1 });

  // Assert
  assert.ok(body.awake && body.vy === 6.5 && body.w === 1 && Math.abs(body.damage - 10) < 1e-9);
});
