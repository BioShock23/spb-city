import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';

import type { PlayerCar } from '../../src/engine/page/player/car-drive.ts';
import type { StandingCar } from '../../src/engine/page/traffic/cars/car-record.ts';
import type { Fleet, FleetCar } from '../../src/engine/page/player/car-drive/fleet.ts';
import { colorOfNumber, createFleet } from '../../src/engine/page/player/car-drive/fleet.ts';

const PLAYER_ID = 7;

let still: StandingCar[];
let player: { x: number; y: number; g: number };
let car: Pick<PlayerCar, 'parkedCar' | 'on' | 'colorSeed' | 'prep'>;
let ready: boolean;
let mode: string;
let cleared: number[];
let fleet: Fleet;

const place = (number: number, x: number, overrides: Partial<FleetCar> = {}) => ({ number, x, y: 0, height: 0.15, yaw: 0, driver: 0, ...overrides });
const numbers = () => still.map(({ number }) => number);

/** Посадка и выход, как их делает car-placement.ts движка. */
const sit = () => {
  still.splice(still.indexOf(car.parkedCar!), 1);
  Object.assign(car, { parkedCar: null, on: true });
  mode = 'car';
};
const leave = (x: number) => {
  car.parkedCar = { x, y: 0, z: 0, yaw: 1, k: 9, c: car.colorSeed } as unknown as StandingCar;
  car.on = false;
  still.push(car.parkedCar);
  mode = 'walk';
};

beforeEach(() => {
  still = [];
  player = { x: 0, y: 0, g: 0.15 };
  ready = true;
  mode = 'walk';
  cleared = [];
  car = { parkedCar: null, on: false, colorSeed: 0, prep: () => ready };
  fleet = createFleet({ car: car as PlayerCar, still, player, ground: () => 0.15, clearParked: (bodies) => cleared.push(bodies.length), canSit: () => mode === 'walk', sit });
});

test('Set_FreeAndTakenCars_PutsOnlyFreeOnStreets', () => {
  // Act
  fleet.set([place(1, 0), place(2, 20, { driver: PLAYER_ID }), place(3, 40)]);

  // Assert
  assert.deepEqual(numbers(), [1, 3]);
});

test('Set_SameCarsAgain_DoesNotDoubleThem', () => {
  // Arrange
  fleet.set([place(1, 0), place(2, 20)]);
  const before = [...still];

  // Act
  fleet.set([place(1, 0), place(2, 25)]);

  // Assert
  assert.deepEqual(still, before);
  assert.equal(still[1].x, 25);
});

test('Set_CarBecameTaken_RemovesItAndLeavesOtherBodiesAlone', () => {
  // Arrange
  const stranger = { x: 5, y: 5 } as StandingCar;
  still.push(stranger);
  fleet.set([place(1, 0)]);

  // Act
  fleet.set([place(1, 0, { driver: PLAYER_ID })]);

  // Assert
  assert.deepEqual(still, [stranger]);
});

test('Set_WrongHeight_PutsWheelsOnGround', () => {
  // Act
  fleet.set([place(1, 0, { height: 3 })]);

  // Assert
  assert.equal(still[0].z, 0);
});

test('Near_SeveralCars_IsNearestWithinReach', () => {
  // Arrange
  fleet.set([place(1, 30), place(2, 1.5)]);

  // Act
  const beside = fleet.near;
  player.x = 15;
  fleet.step(0.016);

  // Assert
  assert.deepEqual([beside, fleet.near], [2, 0]);
});

test('Board_FreeCar_SeatsInItWithItsColor', () => {
  // Arrange
  fleet.set([place(1, 30), place(2, 1)]);

  // Act
  const seated = fleet.board(2);

  // Assert
  assert.deepEqual([seated, car.on, fleet.driven, fleet.near], [true, true, 2, 0]);
  assert.equal(car.colorSeed, colorOfNumber(2));
  assert.deepEqual(numbers(), [1]);
});

test('Board_UnknownOrTakenCar_StaysOnFoot', () => {
  // Arrange
  fleet.set([place(1, 1, { driver: PLAYER_ID })]);

  // Act
  const seated = fleet.board(1);

  // Assert
  assert.deepEqual([seated, car.on], [false, false]);
});

test('Board_CabinIsNotReady_SeatsAsSoonAsItIs', () => {
  // Arrange
  ready = false;
  fleet.set([place(1, 1)]);
  fleet.board(1);
  fleet.set([place(1, 1, { driver: PLAYER_ID })]);
  const waiting = [car.on, fleet.driven, numbers()];

  // Act
  ready = true;
  fleet.step(0.016);

  // Assert
  assert.deepEqual(waiting, [false, 1, [1]]);
  assert.deepEqual([car.on, fleet.driven, numbers()], [true, 1, []]);
});

test('Board_PlayerDiedWhileCabinLoads_DoesNotSeat', () => {
  // Arrange
  ready = false;
  fleet.set([place(1, 1)]);
  fleet.board(1);

  // Act
  mode = 'dead';
  ready = true;
  fleet.step(0.016);

  // Assert
  assert.deepEqual([car.on, fleet.driven], [false, 0]);
});

test('Leave_DrivenCar_StaysSingleUnderItsNumber', () => {
  // Arrange
  fleet.set([place(1, 1)]);
  fleet.board(1);

  // Act
  leave(100);
  const parked = fleet.placeOf(1)!;
  fleet.set([place(1, 100)]);

  // Assert
  assert.deepEqual([parked.x, parked.yaw], [100, 1]);
  assert.deepEqual(numbers(), [1]);
});

test('MayBoard_WithoutPermission_IsRefused', () => {
  // Arrange
  const asked: number[] = [];
  fleet.set([place(4, 1)]);
  const free = fleet.mayBoard();
  fleet.onAsk((number) => void asked.push(number));

  // Act
  const allowed = fleet.mayBoard();

  // Assert
  assert.deepEqual([free, allowed, asked], [true, false, [4]]);
});

test('Step_ManyFrames_ClearsParkedNowAndThen', () => {
  // Arrange
  fleet.set([place(1, 1), place(2, 9)]);

  // Act
  for (let i = 0; i < 60; i++) fleet.step(1 / 60);

  // Assert
  assert.ok(cleared.length > 1 && cleared.length < 10);
  assert.equal(cleared[0], 2);
});
