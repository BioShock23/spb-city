import { startBots } from '../../src/battle/bots/index.ts';
import { createRound } from '../../src/battle/round.ts';
import { NOTHING } from '../../src/weapon/pack.ts';
import { createGame } from './game.ts';
import { createRandom } from './world.ts';
import type { BotLink } from '../../src/battle/bots/index.ts';
import type { BotGrid } from '../../src/battle/bots/crates.ts';
import type { Motion, Pack, Round, ServerMessage, Take } from '../../src/net/protocol.ts';
import type { GameDouble } from './game.ts';

/** города из домов и прудов, каждый [left, low, right, high]; остальное попадает в игру как есть */
export type YardTown = { houses?: number[][]; ponds?: number[][] } & Record<string, unknown>;

/** ящик в своей клетке, номера у ящиков по порядку с единицы */
type YardCrate = Take & { x: number; y: number; pack: Pack };

/** что бот отправил и когда */
interface Sent<Values> {
  at: number;
  values: Values;
}

type SentLists = { [Name in keyof BotLink]: Sent<Parameters<BotLink[Name]>>[] };

/** бот от сервера: движение можно дать прямо здесь */
type HerdBot = { id: number; health?: number; pack?: Pack } & Partial<Motion>;

type BotParts = Parameters<typeof startBots>[1];

interface YardOptions {
  town?: YardTown;
  round?: Partial<Round>;
  crates?: YardCrate[];
  seed?: number;
  weapon?: { world: { trace: () => object } };
  health?: BotParts['health'];
}

const OWN = 99;
const within = (x: number, y: number) => ([left, low, right, high]: number[]) => x > left && x < right && y > low && y < high;

/** Ровный город из прямоугольных домов и прудов [left, low, right, high]. */
export const createYardGame = ({ houses = [], ponds = [], ...rest }: YardTown = {}): GameDouble => {
  const walls = houses.flatMap(([left, low, right, high]) => [[left, low, right, low], [right, low, right, high], [right, high, left, high], [left, high, left, low]]);
  return createGame({
    mode: 'plane',
    isInsideBuilding: (x: number, y: number) => houses.some(within(x, y)),
    water: (x: number, y: number) => ponds.some(within(x, y)),
    ground: (x: number, y: number) => (ponds.some(within(x, y)) ? null : 0.15),
    tileOf: () => 0,
    segs: () => walls,
    ...rest,
  });
};

export const motion = (changes: Partial<Motion> = {}) => ({ at: 0, mode: 'walk', weapon: 'empty', x: 0, y: 0, height: 0.15, yaw: 0, pitch: 0, vx: 0, vy: 0, spin: 0, ...changes }) as Motion;

export const describeRound = (changes: Partial<Round> = {}): { type: 'round' } & Round => {
  const circle = { x: 0, y: 0, radius: 90 };
  return {
    type: 'round', phase: 'fight', until: 1e9, place: '', camp: circle, fighters: 20, left: 20, waiting: 0,
    flight: { x: -100, y: 0, height: 120, vx: 10, vy: 0, since: 0, until: 20_000 },
    zone: { stage: 1, from: circle, to: circle, since: 1e8, until: 1e9, harm: 1 }, ...changes,
  };
};

/** Браузер с ботами без сервера: что они отправили, видно в sent. crates: ящики, каждый в своей клетке. */
export const createYard = ({ town = {}, round: changes, crates = [], seed = 1, weapon, health }: YardOptions = {}) => {
  const sent: SentLists = { lead: [], botShoot: [], botLift: [], botBoard: [], botPark: [], botPack: [] };
  const state = { now: 1000 };
  const game = createYardGame(town);
  const round = createRound();
  const link = { ready: true } as unknown as Record<string, unknown>;
  for (const name of Object.keys(sent) as (keyof SentLists)[]) link[name] = (...values: unknown[]) => (sent[name] as Sent<unknown>[]).push({ at: state.now, values });
  const grid = {
    placeCrate: (_: unknown, cell: Take) => {
      const { x, y } = crates.find(({ column, row }) => column === cell.column && row === cell.row)!;
      return { ...cell, x, y, height: 0.15, yaw: 0 };
    },
  };
  const bots = startBots(game, { round, net: { link: link as unknown as BotLink }, now: () => state.now, random: createRandom(seed), grid: grid as unknown as BotGrid, weapon: weapon as BotParts['weapon'], health });
  const receive = (message: ServerMessage) => {
    round.receive(message);
    bots.receive(message);
  };
  const enter = () => {
    receive({ type: 'welcome', id: OWN, people: [], crates: [] } as unknown as ServerMessage);
    receive({ type: 'crates', crates: crates.map(({ column, row, pack }, i) => ({ number: i + 1, cell: { column, row }, pack })) });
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
    herd: (...list: HerdBot[]) => receive({ type: 'herd', bots: list.map(({ id, health: left = 100, pack = NOTHING, ...rest }) => ({ id, health: left, pack, motion: motion(rest) })) }),
    run(seconds: number, each: () => unknown = () => {}) {
      for (let i = 0; i < seconds * 60; i++) {
        state.now += 1000 / 60;
        bots.step(state.now, 1 / 60);
        each();
      }
    },
  };
};
