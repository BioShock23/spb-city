import assert from 'node:assert/strict';
import { test } from 'node:test';

import { createCars } from '../../src/net/cars.ts';
import { createFigures } from '../../src/net/figures.ts';
import { drawPeers } from '../../src/net/map.ts';
import { project } from '../../src/shared/project.ts';
import { createGame } from '../support/game.ts';
import { stepScenes } from '../support/police-scenes.ts';
import type { Figures } from '../../src/net/figures.ts';
import type { Peer } from '../../src/net/peers.ts';
import type { GameDouble } from '../support/game.ts';
import type { ForeignCar } from '../../src/car/crash.ts';

/** сцена, которую строит stepScenes вместо движка */
interface FakeScene {
  people: { x: number; height: number; posed: { tilt: number } }[];
  bones: { place: { scale?: number } }[];
}

const peer = (id: number, rest = {}) => ({ id, name: `${id}`, mode: 'walk', x: id, y: 5, height: 0, yaw: 0, pitch: 0, weapon: 'empty', health: 100, dead: 0, kick: 0, phase: 0, pace: 0, vx: 0, vy: 0, ...rest }) as Peer;

test('Project_PointAheadBesideBehind_FallsWhereCameraSees', () => {
  const { camera: cam } = createGame();
  const [x, y] = project(cam, [0, 1.72, -10])!;
  assert.ok(Math.abs(x - 0.5) < 1e-9 && Math.abs(y - 0.5) < 1e-9);
  assert.ok(project(cam, [3, 1.72, -10])![0] > 0.5);
  assert.ok(project(cam, [0, 4, -10])![1] < 0.5);
  assert.equal(project(cam, [0, 1.72, 10]), null);
});

test('Cars_DriverComesMovesAndLeaves_OneCarInCity', () => {
  const game = createGame({ still: [{ own: true }] });
  const cars = createCars(game);
  cars.show([peer(3, { height: 1, vx: 3, vy: 4 })]);
  cars.show([peer(3, { x: 50, height: 1, vx: 3, vy: 4 })]);
  const [, car] = game.still;
  assert.deepEqual([game.still.length, car.x, car.z, car.speed, (car as ForeignCar).remote], [2, 50, 0.85, 5, { target: 3, officer: 0 }]);
  cars.show([]);
  assert.deepEqual(game.still, [{ own: true }]);
});

test('Figures_PeersComeAndGo_KeepTheirPlaces', () => {
  const game = createGame({ sceneManager: { entries: [] } });
  const figures = createFigures(game);
  const show = (...peers: Peer[]) => {
    for (let i = 0; i < 3; i++) {
      figures.show(peers);
      stepScenes(game);
    }
    figures.show(peers);
    return (game.sceneManager.entries[0].stage as unknown as FakeScene).people.flatMap(({ height, x }, slot) => (height > -10 ? [[slot, x]] : []));
  };
  assert.deepEqual(show(peer(2), peer(18, { x: 7 })), [[0, 7], [2, 2]]);
  assert.deepEqual(show(peer(18, { x: 8 })), [[0, 8]]);
  assert.deepEqual(show(peer(18), peer(16, { x: 4 })), [[0, 18], [1, 4]]);
});

test('Figures_MorePeersThanPlaces_ExtraAreNotDrawn', () => {
  const game = createGame({ sceneManager: { entries: [] } });
  const figures = createFigures(game);
  const crowd = Array.from({ length: 30 }, (_, i) => peer(i + 1));
  for (let i = 0; i < 3; i++) {
    figures.show(crowd);
    stepScenes(game);
  }
  assert.doesNotThrow(() => figures.show(crowd));
});

test('DrawPeers_FarPlayer_IsPressedToTheEdge', () => {
  const dots: number[][] = [];
  const canvas = { beginPath() {}, fill() {}, stroke() {}, arc: (x: number, y: number) => dots.push([x, y]) };
  drawPeers(canvas as unknown as CanvasRenderingContext2D, { x: 0, y: 0, yaw: 0 }, [peer(1, { x: 0, y: 900 }), peer(2, { x: 20, y: 0 })], 2, 90);
  assert.deepEqual(dots.map((dot) => dot.map(Math.round)), [[0, -90], [40, 0]]);
});

test('DrawPeers_BattleBeyondTheEdge_ShowsOnlyShotsAsArrows', () => {
  // Arrange
  const [dots, arrows]: number[][][] = [[], []];
  const canvas = { beginPath() {}, closePath() {}, lineTo() {}, fill() {}, stroke() {}, arc: (x: number, y: number) => dots.push([x, y]), moveTo: (x: number, y: number) => arrows.push([x, y]) };
  const marks = [{ id: 1, x: 0, y: 900 }, { id: 2, x: 900, y: 0, loud: true }, { id: 3, x: 20, y: 0, loud: true }];

  // Act
  drawPeers(canvas as unknown as CanvasRenderingContext2D, { x: 0, y: 0, yaw: 0 }, marks, 2, 90, true);

  // Assert
  assert.deepEqual([dots, arrows].map((places) => places.map((place) => place.map((value) => Math.round(value) + 0))), [[[40, 0]], [[105, 0]]]);
});

const showOne = (game: GameDouble, figures: Figures, state: Peer) => {
  for (let i = 0; i < 3; i++) {
    figures.show([state]);
    stepScenes(game);
  }
  figures.show([state]);
};

test('Figures_WeaponInHands_OnlyThisGunIsVisible', () => {
  const game = createGame({ sceneManager: { entries: [] } });
  const figures = createFigures(game);
  const visibleGuns = () => (game.sceneManager.entries[0].stage as unknown as FakeScene).bones.filter(({ place }) => place.scale !== 0).length;
  showOne(game, figures, peer(2, { weapon: 'pistol', yaw: Math.PI / 2 }));
  assert.equal(visibleGuns(), 1);
  const [x, height] = figures.muzzle(2)!;
  assert.ok(x > 2.2 && height > 1);
  showOne(game, figures, peer(2, { weapon: 'pistol', health: 0, dead: 1 }));
  assert.equal(visibleGuns(), 0);
});

test('Figures_PlayerDies_LiesBleedsOnceAndIsNoTarget', () => {
  const game = createGame({ sceneManager: { entries: [] } });
  const falls: number[] = [];
  const figures = createFigures(game, { onFall: ({ id }) => falls.push(id) });
  showOne(game, figures, peer(2));
  assert.deepEqual(figures.targets().map(({ id, bottom }) => [id, bottom]), [[2, 0]]);
  showOne(game, figures, peer(2, { health: 0, dead: 1.3 }));
  assert.deepEqual([falls, figures.targets()], [[2], []]);
  assert.ok(Math.abs((game.sceneManager.entries[0].stage as unknown as FakeScene).people[2].posed.tilt + 90) < 1);
  showOne(game, figures, peer(2));
  showOne(game, figures, peer(2, { health: 0, dead: 60 }));
  assert.deepEqual(falls, [2]);
});

test('Cars_PhysicalShellKeepsOwnership_WithoutBecomingAnAvatar', () => {
  const cars = createCars(createGame());
  cars.show([peer(3, { x: 10, y: 20, yaw: Math.PI / 2 })]);
  assert.equal(cars.vehicleAt([12.3, 1, -20]), 3);
  assert.equal(cars.vehicleAt([10, 1, -22.3]), undefined);
  assert.equal(cars.ownerAt([12.3, 1, -20]), undefined);
  assert.equal(cars.ownerAt([10, 1, -22.3]), undefined);
});

test('Figures_PlayerTeleportsBeforeTheyAreBuilt_AppearInNewPlace', () => {
  const game = createGame({ sceneManager: { entries: [] } });
  const figures = createFigures(game);
  figures.show([peer(2)]);
  Object.assign(game.player, { x: 4000 });
  showOne(game, figures, peer(2, { x: 4005 }));
  assert.equal(figures.targets().length, 1);
});
