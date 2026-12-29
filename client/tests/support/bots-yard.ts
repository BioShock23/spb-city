// @ts-nocheck
import { startBots } from '../../src/battle/bots/index.ts';
import { createRound } from '../../src/battle/round.ts';
import { createGame } from './game.ts';
import { createRandom } from './world.ts';

const OWN = 99;
const within = (x: number, y: number) => ([left, low, right, high]) => x > left && x < right && y > low && y < high;

/** Ровный город из прямоугольных домов и прудов [left, low, right, high]. */
export const createYardGame = ({ houses = [], ponds = [], ...rest } = {}) => {
  const walls = houses.flatMap(([left, low, right, high]) => [[left, low, right, low], [right, low, right, high], [right, high, left, high], [left, high, left, low]]);
  return createGame({
    mode: 'plane',
    isInsideBuilding: (x, y) => houses.some(within(x, y)),
    water: (x, y) => ponds.some(within(x, y)),
    ground: (x, y) => (ponds.some(within(x, y)) ? null : 0.15),
    tileOf: () => 0,
    segs: () => walls,
    ...rest,
  });
};

export const motion = (changes = {}) => ({ at: 0, mode: 'walk', weapon: 'empty', x: 0, y: 0, height: 0.15, yaw: 0, pitch: 0, vx: 0, vy: 0, spin: 0, ...changes });

export const describeRound = (changes = {}) => {
  const circle = { x: 0, y: 0, radius: 90 };
  return {
    type: 'round', phase: 'fight', until: 1e9, place: '', camp: circle, fighters: 20, left: 20, waiting: 0,
    flight: { x: -100, y: 0, height: 120, vx: 10, vy: 0, since: 0, until: 20_000 },
    zone: { stage: 1, from: circle, to: circle, since: 1e8, until: 1e9, harm: 1 }, ...changes,
  };
};

/** Браузер с ботами без сервера: что они отправили, видно в sent. crates: ящики, каждый в своей клетке. */
export const createYard = ({ town = {}, round: changes, crates = [], seed = 1, weapon, health } = {}) => {
  const sent = { lead: [], botShoot: [], botTake: [] };
  const state = { now: 1000 };
  const game = createYardGame(town);
  const round = createRound();
  const link = { ready: true };
  for (const name of Object.keys(sent)) link[name] = (...values) => sent[name].push({ at: state.now, values });
  const grid = {
    size: 50,
    cellsAround: () => crates.map(({ column, row }) => ({ column, row })),
    placeCrate: (_, cell) => crates.find(({ column, row }) => column === cell.column && row === cell.row),
  };
  const bots = startBots(game, { round, net: { link }, now: () => state.now, random: createRandom(seed), grid, weapon, health });
  const receive = (message) => {
    round.receive(message);
    bots.receive(message);
  };
  const enter = () => {
    receive({ type: 'welcome', id: OWN, people: [], crates: [] });
    receive(describeRound(changes));
  };
  enter();
  return {
    game, sent, bots, receive, own: OWN,
    /** Следующий бой: у него свои часы. */
    again() {
      state.now = 1000;
      for (const list of Object.values(sent)) list.length = 0;
      enter();
    },
    get now() { return state.now; },
    herd: (...list) => receive({ type: 'herd', bots: list.map(({ id, health: left = 100, ...rest }) => ({ id, health: left, motion: motion(rest) })) }),
    run(seconds: number, each = () => {}) {
      for (let i = 0; i < seconds * 60; i++) {
        state.now += 1000 / 60;
        bots.step(state.now, 1 / 60);
        each();
      }
    },
  };
};
