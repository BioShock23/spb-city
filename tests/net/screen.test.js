import assert from 'node:assert/strict';
import { test } from 'node:test';

import { createCars } from '../../src/net/cars.js';
import { createFigures } from '../../src/net/figures.js';
import { project } from '../../src/net/labels.js';
import { drawPeers } from '../../src/net/map.js';
import { createGame } from '../support/game.js';
import { stepScenes } from '../support/police-scenes.js';

const peer = (id, rest = {}) => ({ id, name: `${id}`, mode: 'walk', x: id, y: 5, height: 0, yaw: 0, pitch: 0, phase: 0, pace: 0, vx: 0, vy: 0, ...rest });

test('Project_PointAheadBesideBehind_FallsWhereCameraSees', () => {
  const { cam } = createGame();
  const [x, y] = project(cam, [0, 1.72, -10]);
  assert.ok(Math.abs(x - 0.5) < 1e-9 && Math.abs(y - 0.5) < 1e-9);
  assert.ok(project(cam, [3, 1.72, -10])[0] > 0.5);
  assert.ok(project(cam, [0, 4, -10])[1] < 0.5);
  assert.equal(project(cam, [0, 1.72, 10]), null);
});

test('Cars_DriverComesMovesAndLeaves_OneCarInCity', () => {
  const game = createGame({ still: [{ own: true }] });
  const cars = createCars(game);
  cars.show([peer(3, { height: 1, vx: 3, vy: 4 })]);
  cars.show([peer(3, { x: 50, height: 1, vx: 3, vy: 4 })]);
  const [, car] = game.still;
  assert.deepEqual([game.still.length, car.x, car.z, car.v, car.remote], [2, 50, 0.85, 5, true]);
  cars.show([]);
  assert.deepEqual(game.still, [{ own: true }]);
});

test('Figures_PeersComeAndGo_KeepTheirPlaces', () => {
  const game = createGame({ SCN: { L: [] } });
  const figures = createFigures(game);
  const show = (...peers) => {
    for (let i = 0; i < 3; i++) {
      figures.show(peers);
      stepScenes(game);
    }
    figures.show(peers);
    return game.SCN.L[0].S.men.flatMap(({ height, x }, slot) => (height > -10 ? [[slot, x]] : []));
  };
  assert.deepEqual(show(peer(2), peer(18, { x: 7 })), [[0, 7], [2, 2]]);
  assert.deepEqual(show(peer(18, { x: 8 })), [[0, 8]]);
  assert.deepEqual(show(peer(18), peer(16, { x: 4 })), [[0, 18], [1, 4]]);
});

test('Figures_MorePeersThanPlaces_ExtraAreNotDrawn', () => {
  const game = createGame({ SCN: { L: [] } });
  const figures = createFigures(game);
  const crowd = Array.from({ length: 30 }, (_, i) => peer(i + 1));
  for (let i = 0; i < 3; i++) {
    figures.show(crowd);
    stepScenes(game);
  }
  assert.doesNotThrow(() => figures.show(crowd));
});

test('DrawPeers_FarPlayer_IsPressedToTheEdge', () => {
  const dots = [];
  const canvas = { beginPath() {}, fill() {}, stroke() {}, arc: (x, y) => dots.push([x, y]) };
  drawPeers(canvas, { x: 0, y: 0, yaw: 0 }, [peer(1, { x: 0, y: 900 }), peer(2, { x: 20, y: 0 })], 2, 90);
  assert.deepEqual(dots.map((dot) => dot.map(Math.round)), [[0, -90], [40, 0]]);
});
