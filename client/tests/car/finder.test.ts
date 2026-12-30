import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';

import { createGame } from '../support/game.ts';
import type { GameDouble } from '../support/game.ts';
import { createWorld } from '../support/world.ts';
import type { World } from '../support/world.ts';

let game: GameDouble;
let world: World;
let boarded: number;

const isShown = (query: string) => !world.document.querySelector<HTMLElement>(query)!.hidden;
const start = async (overrides?: object) => {
  world = createWorld({ html: '' });
  boarded = 0;
  game = createGame({ playerCar: { parkedCar: { x: 0, y: 30, z: 0, yaw: 0 } }, canBoard: () => false, carMarked: true, driveIn: () => boarded++, ...overrides });
  (await import('../../src/car/finder.ts')).startCarFinder(game);
  world.clock.frame(16);
};

beforeEach(() => start());

test('Frame_CarIsMarkedAndFar_ShowsDistanceWithoutOffer', () => {
  // Act
  world.clock.frame(16);

  // Assert
  assert.deepEqual([isShown('#carmark'), isShown('#board')], [true, false]);
  assert.match(world.document.querySelector('#carmark span')!.textContent, /^30/);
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
  world.document.querySelector('#board')!.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true }));

  // Assert
  assert.equal(boarded, 1);
});

for (const [name, change] of [
  ['WhileDriving', { mode: 'car' }],
  ['WithoutCar', { playerCar: { parkedCar: null } }],
] as const)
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
  const dots: number[][] = [];
  const canvas = { beginPath() {}, closePath() {}, fill() {}, stroke() {}, arc() {}, lineTo() {}, moveTo: (x: number, y: number) => dots.push([Math.round(x), Math.round(y)]) };
  world = createWorld({ html: '' });
  game = createGame({ playerCar: { parkedCar: null }, fleet: { free: [{ x: 0, y: 40 }, { x: 60, y: 0 }, { x: 0, y: 500 }] }, canBoard: () => false });
  const finder = (await import('../../src/car/finder.ts')).startCarFinder(game, { shared: true });

  // Act
  finder.drawMap(canvas as unknown as CanvasRenderingContext2D, 1, 100);

  // Assert
  assert.equal(dots.length, 2);
});

test('Frame_SharedCarIsMarkedAndFar_ShowsNoMarkOnScreen', async () => {
  // Arrange
  world = createWorld({ html: '' });
  game = createGame({ playerCar: { parkedCar: { x: 0, y: 30, z: 0, yaw: 0 } }, fleet: { free: [] }, canBoard: () => false, carMarked: true });
  (await import('../../src/car/finder.ts')).startCarFinder(game, { shared: true });

  // Act
  world.clock.frame(16);

  // Assert
  assert.equal(isShown('#carmark'), false);
});

const startShared = async () => {
  world = createWorld({ html: '' });
  game = createGame({ playerCar: { parkedCar: { x: 0, y: 30, z: 0, yaw: 0 } }, fleet: { free: [] }, canBoard: () => false });
  return (await import('../../src/car/finder.ts')).startCarFinder(game, { shared: true });
};

for (const [name, advice, shown] of [
  ['CloserThanReach', { reach: 70, hurry: false }, [true, false]],
  ['FartherThanReach', { reach: 20, hurry: true }, [false, false]],
  ['Hurry', { reach: 300, hurry: true }, [true, true]],
] as const)
  test(`Advise_SharedCar${name}_ShowsMarkAndHintWhenUseful`, async () => {
    // Arrange
    const finder = await startShared();

    // Act
    finder.advise(advice);
    world.clock.frame(16);

    // Assert
    assert.deepEqual([isShown('#carmark'), isShown('#carhint')], shown);
  });

test('Frame_HurryLastsLong_HintGoesAwayAndMarkStays', async () => {
  // Arrange
  const finder = await startShared();
  finder.advise({ reach: 300, hurry: true });
  world.clock.frame(16);

  // Act
  world.clock.frame(8000);

  // Assert
  assert.deepEqual([isShown('#carmark'), isShown('#carhint')], [true, false]);
});

test('DrawMap_ManySharedCars_ShowsThreeNearest', async () => {
  // Arrange
  const dots: number[] = [];
  const canvas = { beginPath() {}, closePath() {}, fill() {}, stroke() {}, arc() {}, lineTo() {}, moveTo: (x: number, y: number) => dots.push(y) } as unknown as CanvasRenderingContext2D;
  const finder = await startShared();
  (game.fleet as unknown as { free: { x: number; y: number }[] }).free = [90, 40, 70, 50, 60].map((y) => ({ x: 0, y }));

  // Act
  finder.drawMap(canvas as unknown as CanvasRenderingContext2D, 1, 100);

  // Assert
  assert.deepEqual(dots.map((y) => Math.round(y + 40)), [7, -3, -13]);
});
