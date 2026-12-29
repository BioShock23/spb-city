// @ts-nocheck
import { createGame } from './game.ts';
import { createGrid } from './police-roads-map.ts';
import { loadPoliceChase } from './subjects/police-chase.ts';
import { createWorld } from './world.ts';

const FPS = 60;
const BLOCK = 80;

const { cos, hypot, sin } = Math;

const edge = ({ points: p, w }, { x, y }) => {
  let best = Infinity;
  for (let i = 0; i < p.length - 2; i += 2) {
    const [dx, dy] = [p[i + 2] - p[i], p[i + 3] - p[i + 1]];
    const share = Math.min(1, Math.max(0, ((x - p[i]) * dx + (y - p[i + 1]) * dy) / (dx * dx + dy * dy)));
    best = Math.min(best, hypot(x - p[i] - dx * share, y - p[i + 1] - dy * share) - w / 2);
  }
  return best;
};

/**
 * Погоня на сетке улиц. Игрок едет на север от точки (0, 10), машины двигаются по скоростям, которые им задала погоня.
 * visible и onScreen решают, видит ли полиция игрока и видит ли игрок место на экране.
 */
export const createChaseStand = async ({ seed = 1, level = 1, speed = 15, roads = createGrid(), visible = () => true, onScreen = () => false, rivals = () => [], seesRival = () => true, ...overrides } = {}) => {
  createWorld({ seed });
  const { createChase } = await loadPoliceChase();
  const sirens = [];
  const looks = [];
  const spots = [];
  const game = createGame({
    mode: 'car',
    carState: { x: 0, y: 10, a: 0, speed, sideSpeed: 0, g: 0 },
    trams: [],
    roads: () => roads,
    shut: () => false,
    ...overrides,
  });
  game.citySound.siren = (distance, side) => void sirens.push({ distance, side });
  const crash = { bodies: [] };
  const state = { points: 0, level, unseen: 0, spot: { x: 0, y: 10, height: 0 } };
  const wanted = {
    state,
    seen(spot) {
      spots.push(spot);
      Object.assign(state, { unseen: 0, spot });
    },
  };
  const sees = (from, height, reach) => {
    looks.push({ x: from.x, y: from.y, height, reach });
    return visible(from);
  };
  const chase = createChase({ game, crash, sees, seesRival, onScreen, wanted, rivals });

  const syncPlayer = () => {
    if (game.mode === 'car') Object.assign(game.player, { x: game.carState.x, y: game.carState.y, yaw: game.carState.a });
  };
  let travelled = 10;
  const movePlayer = (dt: number) => {
    const { carState: drv } = game;
    if (game.mode === 'car') {
      Object.assign(drv, { x: drv.x + sin(drv.a) * drv.speed * dt, y: drv.y + cos(drv.a) * drv.speed * dt });
      travelled += drv.speed * dt;
    }
    syncPlayer();
  };
  const moveBodies = (dt: number) => {
    for (const body of crash.bodies) Object.assign(body, { x: body.x + body.vx * dt, y: body.y + body.vy * dt, yaw: body.yaw + body.w * dt });
  };
  syncPlayer();

  const stand = {
    game, crash, chase, state, sirens, looks, spots,
    player: game.player,
    car: game.carState,
    bodies: () => chase.units.map(({ body }) => body),
    away: (body) => hypot(body.x - game.player.x, body.y - game.player.y),
    speed: (body) => hypot(body.vx, body.vy),
    forward: (body) => body.vx * sin(body.yaw) + body.vy * cos(body.yaw),
    run(seconds: number, each = () => {}) {
      for (let i = 0; i < Math.round(seconds * FPS); i++) {
        if (state.level) state.unseen += 1 / FPS;
        chase.step(1 / FPS);
        moveBodies(1 / FPS);
        movePlayer(1 / FPS);
        each(i / FPS);
      }
    },
    runUntil(ready, limit = 60) {
      for (let i = 0; i < limit * FPS; i++) {
        if (ready()) return i / FPS;
        stand.run(1 / FPS);
      }
      throw new Error('Не дождались нужного состояния');
    },
    /** Игрок ездит вокруг квартала и не уезжает от погони. */
    circle: (seconds: number, each = () => {}) => stand.run(seconds, (time) => {
      if (travelled >= BLOCK) {
        Object.assign(game.carState, { a: game.carState.a + Math.PI / 2, x: Math.round(game.carState.x / BLOCK) * BLOCK, y: Math.round(game.carState.y / BLOCK) * BLOCK });
        travelled = 0;
      }
      each(time);
    }),
    stop: () => Object.assign(game.carState, { speed: 0 }),
    getOut(x = game.player.x, y = game.player.y) {
      game.mode = 'walk';
      Object.assign(game.player, { x, y });
    },
    /** Насколько машина выехала за край дороги; на дороге меньше нуля. */
    offRoad: (body) => Math.min(...roads.map((street) => edge(street, body))),
  };
  return stand;
};
