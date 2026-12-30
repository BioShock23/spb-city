import { createGame } from './game.ts';
import { createGrid } from './police-roads-map.ts';
import { loadPoliceChase } from './subjects/police-chase.ts';
import { createWorld } from './world.ts';
import type { createChase as Start } from '../../src/police/chase/index.ts';
import type { Road } from '../../src/engine/shared/city/decode/roads-and-water.ts';
import type { Wreck } from '../../src/car/wrecks.ts';
import type { Rival } from '../../src/net/peers.ts';
import type { GameDouble } from './game.ts';

interface Spot {
  x: number;
  y: number;
}

interface ChaseOptions {
  seed?: number;
  /** звёзды розыска */
  level?: number;
  /** скорость игрока */
  speed?: number;
  roads?: Road[];
  visible?: (from: Spot) => boolean;
  onScreen?: (spot: Spot, height: number) => boolean;
  rivals?: () => Partial<Rival>[];
  seesRival?: (from: Spot, height: number, rival: Rival, reach?: number) => boolean;
}

interface ChaseStand {
  game: GameDouble;
  crash: { bodies: Wreck[] };
  chase: ReturnType<typeof Start>;
  state: { points: number; level: number; unseen: number; spot: Spot & { height: number } };
  sirens: { distance: number; side: number }[];
  /** откуда и как далеко смотрела полиция */
  looks: (Spot & { height: number; reach?: number })[];
  /** где она видела игрока */
  spots: Spot[];
  player: GameDouble['player'];
  car: GameDouble['carState'];
  bodies: () => Wreck[];
  away: (body: Spot) => number;
  speed: (body: Wreck) => number;
  forward: (body: Wreck) => number;
  /** each видит время каждого кадра */
  run: (seconds: number, each?: (time: number) => void) => void;
  /** сколько секунд ждали */
  runUntil: (ready: () => unknown, limit?: number) => number;
  circle: (seconds: number, each?: (time: number) => void) => void;
  stop: () => void;
  getOut: (x?: number, y?: number) => void;
  offRoad: (body: Spot) => number;
}

const FPS = 60;
const BLOCK = 80;

const { cos, hypot, sin } = Math;

const edge = ({ points: p, w }: Road, { x, y }: Spot) => {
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
export const createChaseStand = async ({ seed = 1, level = 1, speed = 15, roads = createGrid(), visible = () => true, onScreen = () => false, rivals = () => [], seesRival = () => true, ...overrides }: ChaseOptions & Record<string, unknown> = {}): Promise<ChaseStand> => {
  createWorld({ seed });
  const { createChase } = await loadPoliceChase();
  const sirens: ChaseStand['sirens'] = [];
  const looks: ChaseStand['looks'] = [];
  const spots: Spot[] = [];
  const game = createGame({
    mode: 'car',
    carState: { x: 0, y: 10, a: 0, speed, sideSpeed: 0, g: 0 },
    trams: [],
    roads: () => roads,
    shut: () => false,
    ...overrides,
  });
  game.citySound.siren = (distance: number, side: number) => void sirens.push({ distance, side });
  const crash: ChaseStand['crash'] = { bodies: [] };
  const state = { points: 0, level, unseen: 0, spot: { x: 0, y: 10, height: 0 } };
  const wanted = {
    state,
    seen(spot: ChaseStand['state']['spot']) {
      spots.push(spot);
      Object.assign(state, { unseen: 0, spot });
    },
  };
  const sees = (from: Spot, height: number, reach?: number) => {
    looks.push({ x: from.x, y: from.y, height, reach });
    return visible(from);
  };
  const chase: ChaseStand['chase'] = createChase({ game, crash, sees, seesRival, onScreen, wanted, rivals });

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

  const stand: ChaseStand = {
    game, crash, chase, state, sirens, looks, spots,
    player: game.player,
    car: game.carState,
    bodies: () => (chase.units as { body: Wreck }[]).map(({ body }) => body),
    away: (body: Spot) => hypot(body.x - game.player.x, body.y - game.player.y),
    speed: (body: Wreck) => hypot(body.vx, body.vy),
    forward: (body: Wreck) => body.vx * sin(body.yaw) + body.vy * cos(body.yaw),
    run(seconds: number, each: (time: number) => void = () => {}) {
      for (let i = 0; i < Math.round(seconds * FPS); i++) {
        if (state.level) state.unseen += 1 / FPS;
        chase.step(1 / FPS);
        moveBodies(1 / FPS);
        movePlayer(1 / FPS);
        each(i / FPS);
      }
    },
    runUntil(ready: () => unknown, limit = 60) {
      for (let i = 0; i < limit * FPS; i++) {
        if (ready()) return i / FPS;
        stand.run(1 / FPS);
      }
      throw new Error('Не дождались нужного состояния');
    },
    /** Игрок ездит вокруг квартала и не уезжает от погони. */
    circle: (seconds: number, each: (time: number) => void = () => {}) => stand.run(seconds, (time) => {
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
    offRoad: (body: Spot) => Math.min(...roads.map((street) => edge(street, body))),
  };
  return stand;
};
