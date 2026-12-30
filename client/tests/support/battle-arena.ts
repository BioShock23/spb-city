import { readFileSync } from 'node:fs';

import { startBots } from '../../src/battle/bots/index.ts';
import { createRound } from '../../src/battle/round.ts';
import { WEAPONS } from '../../src/weapon/catalog.ts';
import { exchange, isEmpty, NOTHING, without } from '../../src/weapon/pack.ts';
import { createStocks } from './stocks.ts';
import { createRandom } from './world.ts';
import type { Game } from '../../src/engine/page/boot/startup/game-object.ts';
import type { Bots } from '../../src/battle/bots/index.ts';
import type { BattleRound } from '../../src/battle/round.ts';
import type { Circle, Flight, Lift, Motion, Pack, Park, Parked, Phase, Round, ServerMessage, Shot, Weapon, Zone } from '../../src/net/protocol.ts';
import type { WeaponName } from '../../src/weapon/catalog.ts';

/** боец, каким его знает сервер */
interface ArenaFighter {
  id: number;
  health: number;
  motion: Motion;
  /** когда о нём рассказывали в последний раз */
  heard: number;
  /** когда сможет выстрелить */
  ready: number;
  weapon: Weapon;
  pack: Pack;
  /** номер браузера, который его ведёт */
  leader: number;
}

interface ArenaClient {
  id: number;
  round: BattleRound;
  game: Game;
  lead: null;
  bots: Bots;
  receive: (message: ServerMessage) => void;
}

interface ArenaLog {
  deaths: { pack: Pack; id: number; by: number; weapon: Weapon; at: number; x: number; y: number }[];
  shots: number;
  /** выстрелы не по правилам оружия */
  refused: number;
  hits: number;
  water: number;
  inside: number;
  jumps: number[];
  landings: number[];
  kinds: Record<string, number>;
  guns: number;
  /** сколько раз из ящика что-то взяли */
  lifts: number;
  /** поездки: сколько метров проехал и сколько секунд */
  rides: { id: number; at: number; metres: number; seconds: number }[];
}

export interface ArenaOptions {
  middle?: { x: number; y: number };
  radius?: number;
  count?: number;
  seed?: number;
  browsers?: number;
  height?: number;
  /** общие машины: x, y, высота, курс */
  cars?: number[][];
  onStep?: (state: { now: number; fighters: Map<number, ArenaFighter>; frame: number }) => void;
}

/** Как на сервере, server/src/crates.rs. */
const CRATE_REACH = 10;
const HASTE = 300;
const AWAY = 1500;
const SIGHT = 600;
const SPEED = 45;
const HEART = 0.6;
const START = 1000;
/** Как на сервере, server/src/battle/ring.rs: сколько секунд круг ждёт, сжимается, до какого радиуса и сколько отнимает снаружи. */
const STAGES = [[75, 50, 350, 1], [45, 40, 190, 3], [35, 30, 90, 5], [25, 25, 35, 8], [15, 30, 0, 12]];
const powerAt = (distance: number, [full, none]: number[] = [Infinity, Infinity]) => (distance <= full ? 1 : Math.max(0, (none - distance) / (none - full)));

const readArenaSource = () => readFileSync(new URL('../../../server/src/arenas.rs', import.meta.url), 'utf8');

/** Все места боя из списка мест сервера. */
export const readArenas = () =>
  [...readArenaSource().matchAll(/name: "(.+)",\s+kind: .+,\s+center: \((.+), (.+)\),\s+radius: (.+),/g)].map(([, name, x, y, radius]) => ({ name, x: Number(x), y: Number(y), radius: Number(radius) }));

/** Общие машины этого места из списка мест сервера. */
export const readArenaCars = (name: string) => {
  const source = readArenaSource();
  const arena = source.slice(source.indexOf(`name: "${name}"`));
  const cars = arena.slice(arena.indexOf('cars: &['), arena.indexOf('scooters: &['));
  return [...cars.matchAll(/\(([^()]+)\)/g)].map(([, numbers]) => numbers.split(',').filter((part) => part.trim()).map(Number));
};

/** Сервер боя в миниатюре: круг, урон, ящики, места. Боты и правила их выстрелов настоящие. */
export const createArena = (game: Game, { middle = { x: 0, y: 0 }, radius = 600, count = 20, seed = 1, browsers = 1, height = 320, cars = [], onStep = () => {} }: ArenaOptions = {}) => {
  const random = createRandom(seed);
  let now = START;
  const start = { ...middle, radius };
  const angle = random() * Math.PI * 2;
  const long = (radius + 75) * 2;
  const flight: Flight = { x: middle.x - (Math.sin(angle) * long) / 2, y: middle.y - (Math.cos(angle) * long) / 2, height, vx: Math.sin(angle) * SPEED, vy: Math.cos(angle) * SPEED, since: now + 1000, until: now + 1000 + (long / SPEED) * 1000 };
  const fighters = new Map<number, ArenaFighter>();
  const stocks = createStocks(middle, radius, random);
  const log: ArenaLog = { deaths: [], shots: 0, refused: 0, hits: 0, water: 0, inside: 0, jumps: [], landings: [], kinds: {}, guns: 0, lifts: 0, rides: [] };
  const garage: Parked[] = cars.map(([x, y, top, yaw], i) => ({ number: i + 1, x, y, height: top, yaw, driver: 0 }));
  let zone: Zone = { stage: 0, from: start, to: start, since: flight.until, until: flight.until, harm: 1 };
  let stage = -1;
  let phase = 'flight' as Phase;

  const own = 1000;
  const clients = Array.from({ length: browsers }, (_, i) => {
    const round = createRound();
    const seat = { ...game, mode: 'plane', player: { ...game.player, x: middle.x, y: middle.y } } as Game;
    const client = { id: own + i, round, game: seat, lead: null } as ArenaClient;
    const link = {
      ready: true,
      lead: (list: readonly { id: number; motion: Motion }[]) => list.forEach(({ id, motion }) => move(client, id, motion)),
      botShoot: (id: number, shot: Shot) => shoot(id, shot),
      botLift: (id: number, wanted: Lift) => lift(id, wanted),
      botBoard: (id: number, number: number) => board(id, number),
      botPark: (id: number, place: Park) => leave(id, place),
      botPack: (id: number, pack: Pack) => void Object.assign(fighters.get(id)!, { pack }),
    };
    client.bots = startBots(seat, { round, net: { link }, now: () => now, random: createRandom(seed * 31 + i) });
    client.receive = (message: ServerMessage) => {
      round.receive(message);
      client.bots.receive(message);
    };
    return client;
  });
  const tell = (message: ServerMessage) => clients.forEach((client) => client.receive(message));

  const describe = (): { type: 'round' } & Round => ({ type: 'round', phase, until: 0, place: '', camp: start, flight, zone, fighters: count, left: alive().length, waiting: 0 });
  const alive = () => [...fighters.values()].filter(({ health }) => health > 0);

  const move = (client: ArenaClient, id: number, motion: Motion) => {
    const fighter = fighters.get(id);
    if (!fighter || fighter.health <= 0 || fighter.leader !== client.id) return;
    const before = fighter.motion;
    if (before.mode === 'plane' && motion.mode !== 'plane') log.jumps.push(now);
    if (before.mode === 'glide' && motion.mode === 'walk') log.landings.push(now);
    const car = garage.find(({ driver }) => driver === id);
    if (motion.mode === 'car') {
      if (!car) log.refused++;
      else Object.assign(car, { x: motion.x, y: motion.y, height: motion.height, yaw: motion.yaw });
      if (before.mode === 'car') log.rides.findLast((ride) => ride.id === id)!.metres += Math.hypot(motion.x - before.x, motion.y - before.y);
    }
    fighter.motion = motion;
    fighter.heard = now;
  };

  /** Правила машин как на сервере: первому, кто дошёл пешком. */
  const board = (id: number, number: number) => {
    const { motion, health } = fighters.get(id)!;
    const car = garage.find((one) => one.number === number)!;
    const allowed = !car.driver && health > 0 && motion.mode === 'walk' && Math.hypot(car.x - motion.x, car.y - motion.y) < 12;
    if (allowed) {
      car.driver = id;
      log.rides.push({ id, at: now, metres: 0, seconds: 0 });
    }
    tell({ type: 'cars', cars: [{ ...car }] });
  };

  const leave = (id: number, place?: Park) => {
    const car = garage.find(({ driver }) => driver === id);
    if (!car) return;
    Object.assign(car, place, { driver: 0 });
    const ride = log.rides.findLast((one) => one.id === id)!;
    ride.seconds = (now - ride.at) / 1000;
    tell({ type: 'cars', cars: [{ ...car }] });
  };

  const kill = (fighter: ArenaFighter, by: number, weapon: Weapon) => {
    fighter.health = 0;
    log.deaths.push({ pack: fighter.pack, id: fighter.id, by, weapon, at: now, x: fighter.motion.x, y: fighter.motion.y });
    tell({ type: 'died', id: fighter.id, by, weapon });
    leave(fighter.id);
    tell({ type: 'placed', id: fighter.id, place: alive().length + 1, kills: 0 });
  };

  const hurt = (fighter: ArenaFighter, damage: number, by: number, weapon: Weapon) => {
    if (fighter.health <= 0) return;
    fighter.health = Math.max(0, fighter.health - damage);
    if (fighter.health <= 0) kill(fighter, by, weapon);
  };

  const shoot = (id: number, { weapon, rays }: Shot) => {
    const shooter = fighters.get(id);
    const rules = WEAPONS[weapon as WeaponName];
    if (!shooter || shooter.health <= 0) return;
    if (!rules || rays.length > (rules.pellets ?? 1) || shooter.ready > now + HASTE || shooter.weapon !== weapon) return void log.refused++;
    shooter.ready = Math.max(shooter.ready, now) + rules.interval * 1000;
    log.shots++;
    tell({ type: 'fired', id, weapon, rays } as ServerMessage);
    for (const { target } of rays) {
      const victim = fighters.get(target);
      if (!victim || !['walk', 'glide', 'fall', 'car'].includes(victim.motion.mode) || now - victim.heard > AWAY) continue;
      log.hits++;
      const distance = Math.hypot(victim.motion.x - shooter.motion.x, victim.motion.y - shooter.motion.y);
      if (distance <= (rules.range ?? 350)) hurt(victim, rules.damage * powerAt(distance, rules.falloff), id, weapon);
    }
  };

  /** Каждая вещь достаётся первому, кто дошёл до клетки ящика. */
  const lift = (id: number, { number, pack: want, left: own }: Lift) => {
    const stock = stocks.find((one) => one.number === number)!;
    const fighter = fighters.get(id)!;
    const isNear = [[stock.cell.column, fighter.motion.x], [stock.cell.row, fighter.motion.y]].every(([index, place]) => Math.abs(place - (index - 1999.5) * 50) <= 25 + CRATE_REACH);
    if (!isNear) log.refused++;
    const got = isNear ? without(stock.pack, without(stock.pack, want)) : NOTHING;
    const left = got.weapons.length ? own : 'empty';
    stock.pack = exchange(stock.pack, got, left);
    if (got.weapons.length) {
      [fighter.weapon] = got.weapons;
      log.guns++;
    }
    if (!isEmpty(got)) log.lifts++;
    tell({ type: 'lifted', number, by: id, pack: got, left });
  };

  const share = () => {
    clients.forEach((client, i) => {
      const herd = alive().filter(({ id }) => id % browsers === i || browsers === 1);
      herd.forEach((fighter) => (fighter.leader = client.id));
      client.receive({ type: 'herd', bots: herd.map(({ id, health, motion, pack }) => ({ id, health, motion, pack })) });
    });
  };

  const show = () => {
    for (const client of clients) {
      const { x, y } = client.game.player;
      const neighbors = alive().filter(({ motion }) => Math.hypot(motion.x - x, motion.y - y) < SIGHT).map(({ id, health, motion }) => ({ id, health: Math.ceil(health), stars: 0, motion }));
      client.receive({ type: 'snapshot', time: now, neighbors });
    }
  };

  const last = game.freeAt(middle.x + (random() - 0.5) * radius * HEART, middle.y + (random() - 0.5) * radius * HEART, 1) ?? [middle.x, middle.y];

  /** Круг внутри прежнего, в который попадает конечная точка. */
  const nextCircle = (outer: Circle, size: number): Circle => {
    if (!size) return { x: last[0], y: last[1], radius: 0 };
    for (let i = 0; i < 300; i++) {
      const [turn, away] = [random() * Math.PI * 2, Math.sqrt(random()) * Math.min(size, outer.radius - size)];
      const to = { x: last[0] + Math.sin(turn) * away, y: last[1] + Math.cos(turn) * away, radius: size };
      if (Math.hypot(to.x - outer.x, to.y - outer.y) <= outer.radius - size) return to;
    }
    const share = 1 - size / outer.radius;
    return { x: outer.x + (last[0] - outer.x) * share, y: outer.y + (last[1] - outer.y) * share, radius: size };
  };

  const nextStage = () => {
    stage++;
    const [wait, shrink, size, harm] = STAGES[stage];
    const to = nextCircle(zone.to, size);
    zone = { stage: stage + 1, from: zone.to, to, since: now + wait * 1000, until: now + (wait + shrink) * 1000, harm };
    tell(describe());
  };

  tell({ type: 'welcome', id: own, people: [], crates: [] } as unknown as ServerMessage);
  tell({ type: 'cars', cars: garage.map((car) => ({ ...car })) });
  tell({ type: 'crates', crates: stocks.map((stock) => ({ ...stock })) });
  tell(describe());
  const plane = () => clients[0].round.plane(now)!;
  for (let id = 1; id <= count; id++) {
    const motion: Motion = { at: now, mode: 'plane', weapon: 'empty', ...plane(), pitch: 0, vx: 0, vy: 0, spin: 0 } as Motion;
    fighters.set(id, { id, health: 100, motion, heard: now, ready: 0, weapon: 'empty', pack: NOTHING, leader: 0 });
  }

  let [frame, burnt, shown] = [0, now, 0];
  const stats = { spent: 0, frames: 0, worst: 0, times: [] as number[] };
  return {
    log, clients, fighters, alive, share, stats, tell, show, stocks,
    get now() { return now; },
    get zone() { return clients[0].round.circle(now); },
    /** Подготовка карты, пока все ждут начала. */
    prepare(frames: number) {
      const frozen = clients.map(({ bots }) => bots);
      for (let i = 0; i < frames; i++) frozen.forEach((bots) => bots.step(0, 0));
    },
    step(ms = 1000 / 60) {
      now += ms;
      frame++;
      if (phase === 'flight' && now >= flight.until) {
        phase = 'fight';
        nextStage();
      } else if (phase === 'fight' && now >= zone.until && stage < STAGES.length - 1) nextStage();
      const began = performance.now();
      clients.forEach(({ bots }) => bots.step(now, ms / 1000));
      const took = (performance.now() - began) / browsers;
      stats.times.push(took);
      if (now - shown >= 50) {
        shown = now;
        show();
      }
      if (now - burnt >= 1000) {
        burnt = now;
        const circle = clients[0].round.circle(now)!;
        for (const fighter of alive()) {
          const { mode, x, y, height } = fighter.motion;
          if (mode !== 'walk' && mode !== 'car') continue;
          if (game.water(x, y) && game.ground(x, y, height + 1) === null) log.water++;
          if (game.isInsideBuilding(x, y)) log.inside++;
          if (phase === 'fight' && Math.hypot(x - circle.x, y - circle.y) > circle.radius) hurt(fighter, zone.harm, 0, 'empty');
        }
      }
      onStep({ now, fighters, frame });
    },
  };
};
