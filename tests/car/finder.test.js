import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';

import { createGame } from '../support/game.js';
import { load } from '../support/load.js';
import { createWorld } from '../support/world.js';

let game;
let world;
let boarded;

const isShown = (query) => !world.document.querySelector(query).hidden;
const start = async (overrides) => {
  world = createWorld({ html: '' });
  boarded = 0;
  game = createGame({ playerCar: { parkedCar: { x: 0, y: 30, z: 0, yaw: 0 } }, canBoard: () => false, carMarked: true, driveIn: () => boarded++, ...overrides });
  (await load('src/car/finder.js')).startCarFinder(game);
  world.clock.frame(16);
};

beforeEach(() => start());

test('Frame_CarIsMarkedAndFar_ShowsDistanceWithoutOffer', () => {
  // Act
  world.clock.frame(16);

  // Assert
  assert.deepEqual([isShown('#carmark'), isShown('#board')], [true, false]);
  assert.match(world.document.querySelector('#carmark span').textContent, /^30/);
});

test('Frame_PlayerIsBesideCar_OffersToSitInsteadOfMark', () => {
  // Arrange
  game.canBoard = () => true;

  // Act
  world.clock.frame(16);

  // Assert
  assert.deepEqual([isShown('#carmark'), isShown('#board')], [false, true]);
});

test('Tap_OnOffer_SitsInCar', async () => {
  // Arrange
  await start({ canBoard: () => true });

  // Act
  world.document.querySelector('#board').dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true }));

  // Assert
  assert.equal(boarded, 1);
});

for (const [name, change] of [
  ['WhileDriving', { mode: 'car' }],
  ['WithoutCar', { playerCar: { parkedCar: null } }],
])
  test(`Frame_${name}_ShowsNothing`, () => {
    // Arrange
    Object.assign(game, change);

    // Act
    world.clock.frame(16);

    // Assert
    assert.deepEqual([isShown('#carmark'), isShown('#board')], [false, false]);
  });

test('DrawMap_SharedCars_ShowsOnlyThoseWithinMap', async () => {
  // Arrange
  const dots = [];
  const canvas = { beginPath() {}, fill() {}, stroke() {}, arc: (x, y) => dots.push([Math.round(x), Math.round(y)]) };
  world = createWorld({ html: '' });
  game = createGame({ playerCar: { parkedCar: null }, fleet: { free: [{ x: 0, y: 40 }, { x: 60, y: 0 }, { x: 0, y: 500 }] }, canBoard: () => false });
  const finder = (await load('src/car/finder.js')).startCarFinder(game, { shared: true });

  // Act
  finder.drawMap(canvas, 1, 100);

  // Assert
  assert.equal(dots.length, 2);
});

test('Frame_SharedCarIsMarkedAndFar_ShowsNoMarkOnScreen', async () => {
  // Arrange
  world = createWorld({ html: '' });
  game = createGame({ playerCar: { parkedCar: { x: 0, y: 30, z: 0, yaw: 0 } }, fleet: { free: [] }, canBoard: () => false, carMarked: true });
  (await load('src/car/finder.js')).startCarFinder(game, { shared: true });

  // Act
  world.clock.frame(16);

  // Assert
  assert.equal(isShown('#carmark'), false);
});
