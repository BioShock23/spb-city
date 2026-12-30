import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';

import { createGiftCar } from '../../src/engine/page/player/car-drive/gift-car.ts';
import type { GiftCar } from '../../src/engine/page/player/car-drive/gift-car.ts';
import type { StandingCar } from '../../src/engine/page/traffic/cars/car-record.ts';

const PLACE = { x: 100, y: 50, z: 0, yaw: 0, colorSeed: 0.3 };

let own: StandingCar;
let still: StandingCar[];
let player: { x: number; y: number; g: number };
let car: { parkedCar: StandingCar | null; colorSeed: number };
let cleared: StandingCar[];
let gift: GiftCar;

beforeEach(() => {
  own = { x: 0, y: 0, z: 0, yaw: 0, kind: 9, colorSeed: 0.6, lit: 0, on: 1 };
  still = [own];
  player = { x: 101.5, y: 50, g: 0.15 };
  car = { parkedCar: own, colorSeed: 0.6 };
  cleared = [];
  gift = createGiftCar({ car, still, player, clearParked: (bodies) => cleared.push(...bodies), place: PLACE });
  gift.step(0.1);
});

test('Step_ManyTimes_KeepsOneGiftNextToOwnCar', () => {
  // Act
  for (let i = 0; i < 20; i++) gift.step(0.1);

  // Assert
  assert.equal(still.length, 2);
  assert.deepEqual([still[1].x, still[1].y], [100, 50]);
  assert.equal(car.parkedCar, own);
  assert.ok(cleared.every((body) => body === still[1]));
});

test('IsBeside_PlayerWalkedAway_IsFalse', () => {
  // Arrange
  const wasBeside = gift.isBeside();

  // Act
  player.x = 110;

  // Assert
  assert.equal(wasBeside, true);
  assert.equal(gift.isBeside(), false);
});

test('Take_Beside_BecomesPlayersCarAndNeverComesBack', () => {
  // Arrange
  const body = still[1];

  // Act
  gift.take();
  still.splice(still.indexOf(body), 1);
  gift.step(1);

  // Assert
  assert.equal(car.parkedCar, body);
  assert.equal(car.colorSeed, 0.3);
  assert.deepEqual(still, []);
  assert.equal(gift.isBeside(), false);
});

test('Take_FarAway_LeavesOwnCar', () => {
  // Arrange
  player.x = 0;

  // Act
  gift.take();

  // Assert
  assert.equal(car.parkedCar, own);
  assert.equal(still.length, 2);
});

test('Step_GiftWasSmashedAndForgotten_StandsInPlaceAgain', () => {
  // Arrange
  still[1].x = 130;
  still.splice(1, 1);

  // Act
  gift.step(0.1);

  // Assert
  assert.deepEqual([still[1].x, still[1].y], [100, 50]);
});
