import { startBots } from '../../src/battle/bots/index.js';
import { createRound } from '../../src/battle/round.js';
import { WEAPONS } from '../../src/weapon/catalog.js';
import { createRandom } from './world.js';

const HASTE = 300;
const AWAY = 1500;
const SIGHT = 600;
const SPEED = 45;
const HEART = 0.6;
const START = 1000;
/** Как на сервере, server/src/battle/ring.rs: сколько секунд круг ждёт, сжимается, до какого радиуса и сколько отнимает снаружи. */
const STAGES = [[75, 50, 350, 1], [45, 40, 190, 3], [35, 30, 90, 5], [25, 25, 35, 8], [15, 30, 0, 12]];
const SHARES = { pistol: 10, mp9: 8, apc9: 8, shotgun: 8, beretta: 6, rifle: 6, scar: 3, aa12: 3, mrad: 1, barrett: 1, medkit: 23 };
const KINDS = Object.entries(SHARES).flatMap(([name, share]) => Array(share).fill(name));
const CELL = 50;
const ORIGIN = 2000;

/** Сетка ящиков боя: клетка 50 метров, треть ящиков с аптечками. */
export const createBattleGrid = (seed) => {
  const cellAt = (x, y) => ({ column: Math.floor(x / CELL) + ORIGIN, row: Math.floor(y / CELL) + ORIGIN });
  return {
    size: CELL,
    cellsAround(x, y, reach) {
      const { column, row } = cellAt(x, y);
      const cells = [];
      for (let right = -reach; right <= reach; right++) for (let up = -reach; up <= reach; up++) cells.push({ column: column + right, row: row + up });
      return cells;
    },
    placeCrate(game, cell) {
      const random = createRandom(cell.column * 7919 + cell.row * 104729 + seed);
      for (let i = 0; i < 8; i++) {
        const spot = game.freeAt((cell.column - ORIGIN + random()) * CELL, (cell.row - ORIGIN + random()) * CELL, 0.8);
        if (!spot) continue;
        const { column, row } = cellAt(...spot);
        if (column !== cell.column || row !== cell.row || !game.streetAt(...spot, 10)) continue;
        return { ...cell, x: spot[0], y: spot[1], weapon: KINDS[Math.floor(random() * KINDS.length)] };
      }
      return null;
    },
  };
};

const powerAt = (distance, [full, none] = [Infinity, Infinity]) => (distance <= full ? 1 : Math.max(0, (none - distance) / (none - full)));

/** Сервер боя в миниатюре: круг, урон, ящики, места. Боты и правила их выстрелов настоящие. */
export const createArena = (game, { middle = { x: 0, y: 0 }, radius = 600, count = 20, seed = 1, browsers = 1, height = 320, onStep = () => {} } = {}) => {
  const random = createRandom(seed);
  let now = START;
  const start = { ...middle, radius };
  const angle = random() * Math.PI * 2;
  const long = (radius + 75) * 2;
  const grid = createBattleGrid(seed);
  const flight = { x: middle.x - (Math.sin(angle) * long) / 2, y: middle.y - (Math.cos(angle) * long) / 2, height, vx: Math.sin(angle) * SPEED, vy: Math.cos(angle) * SPEED, since: now + 1000, until: now + 1000 + (long / SPEED) * 1000 };
  const fighters = new Map();
  const opened = new Map();
  const log = { deaths: [], shots: 0, refused: 0, hits: 0, water: 0, inside: 0, jumps: [], landings: [], kinds: {}, guns: 0 };
  let zone = { stage: 0, from: start, to: start, since: flight.until, until: flight.until, harm: 1 };
  let stage = -1;
  let phase = 'flight';

  const own = 1000;
  const clients = Array.from({ length: browsers }, (_, i) => {
    const round = createRound();
    const seat = { ...game, mode: 'plane', pl: { ...game.pl, x: middle.x, y: middle.y } };
    const client = { id: own + i, round, game: seat, lead: null };
    const link = {
      ready: true,
      lead: (list) => list.forEach(({ id, motion }) => move(client, id, motion)),
      botShoot: (id, shot) => shoot(id, shot),
      botTake: (id, cell) => take(id, cell),
    };
    client.bots = startBots(seat, { round, net: { link }, now: () => now, random: createRandom(seed * 31 + i), grid });
    client.receive = (message) => {
      round.receive(message);
      client.bots.receive(message);
    };
    return client;
  });
  const tell = (message) => clients.forEach((client) => client.receive(message));

  const describe = () => ({ type: 'round', phase, until: 0, place: '', camp: start, flight, zone, fighters: count, left: alive().length, waiting: 0 });
  const alive = () => [...fighters.values()].filter(({ health }) => health > 0);

  const move = (client, id, motion) => {
    const fighter = fighters.get(id);
    if (!fighter || fighter.health <= 0 || fighter.leader !== client.id) return;
    const before = fighter.motion;
    if (before.mode === 'plane' && motion.mode === 'glide') log.jumps.push(now);
    if (before.mode === 'glide' && motion.mode === 'walk') log.landings.push(now);
    fighter.motion = motion;
    fighter.heard = now;
  };

  const kill = (fighter, by, weapon) => {
    fighter.health = 0;
    log.deaths.push({ id: fighter.id, by, weapon, at: now, x: fighter.motion.x, y: fighter.motion.y });
    tell({ type: 'died', id: fighter.id, by, weapon });
    tell({ type: 'placed', id: fighter.id, place: alive().length + 1, kills: 0 });
  };

  const hurt = (fighter, damage, by, weapon) => {
    if (fighter.health <= 0) return;
    fighter.health = Math.max(0, fighter.health - damage);
    if (fighter.health <= 0) kill(fighter, by, weapon);
  };

  const shoot = (id, { weapon, rays }) => {
    const shooter = fighters.get(id);
    const rules = WEAPONS[weapon];
    if (!shooter || shooter.health <= 0) return;
    if (!rules || rays.length > (rules.pellets ?? 1) || shooter.ready > now + HASTE || shooter.weapon !== weapon) return void log.refused++;
    shooter.ready = Math.max(shooter.ready, now) + rules.interval * 1000;
    log.shots++;
    tell({ type: 'fired', id, weapon, rays });
    for (const { target } of rays) {
      const victim = fighters.get(target);
      if (!victim || !['walk', 'glide', 'car'].includes(victim.motion.mode) || now - victim.heard > AWAY) continue;
      log.hits++;
      const distance = Math.hypot(victim.motion.x - shooter.motion.x, victim.motion.y - shooter.motion.y);
      if (distance <= (rules.range ?? 350)) hurt(victim, rules.damage * powerAt(distance, rules.falloff), id, weapon);
    }
  };

  const take = (id, cell) => {
    const key = `${cell.column}:${cell.row}`;
    if (opened.has(key)) return;
    const crate = clients.map(({ bots }) => bots.crateAt?.(cell)).find(Boolean);
    const taken = { type: 'taken', ...cell, by: id, until: Infinity };
    opened.set(key, taken);
    const fighter = fighters.get(id);
    fighter.weapon = crate?.weapon ?? fighter.weapon;
    log.guns++;
    tell(taken);
  };

  const share = () => {
    clients.forEach((client, i) => {
      const herd = alive().filter(({ id }) => id % browsers === i || browsers === 1);
      herd.forEach((fighter) => (fighter.leader = client.id));
      client.receive({ type: 'herd', bots: herd.map(({ id, health, motion }) => ({ id, health, motion })) });
    });
  };

  const show = () => {
    for (const client of clients) {
      const { x, y } = client.game.pl;
      const neighbors = alive().filter(({ motion }) => Math.hypot(motion.x - x, motion.y - y) < SIGHT).map(({ id, health, motion }) => ({ id, health: Math.ceil(health), stars: 0, motion }));
      client.receive({ type: 'snapshot', time: now, neighbors });
    }
  };

  const last = game.freeAt(middle.x + (random() - 0.5) * radius * HEART, middle.y + (random() - 0.5) * radius * HEART, 1) ?? [middle.x, middle.y];

  /** Круг внутри прежнего, в который попадает конечная точка. */
  const nextCircle = (outer, size) => {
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

  tell({ type: 'welcome', id: own, people: [], crates: [] });
  tell(describe());
  const plane = () => clients[0].round.plane(now);
  for (let id = 1; id <= count; id++) {
    const motion = { at: now, mode: 'plane', weapon: 'empty', ...plane(), pitch: 0, vx: 0, vy: 0, spin: 0 };
    fighters.set(id, { id, health: 100, motion, heard: now, ready: 0, weapon: 'empty', leader: 0 });
  }

  let [frame, burnt, shown] = [0, now, 0];
  const stats = { spent: 0, frames: 0, worst: 0, times: [] };
  return {
    log, clients, fighters, alive, share, stats, tell, show, opened,
    get now() { return now; },
    get zone() { return clients[0].round.circle(now); },
    /** Подготовка карты, пока все ждут начала. */
    prepare(frames) {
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
        const circle = clients[0].round.circle(now);
        for (const fighter of alive()) {
          const { mode, x, y, height } = fighter.motion;
          if (mode !== 'walk') continue;
          if (game.water(x, y) && game.ground(x, y, height + 1) === null) log.water++;
          if (game.inB(x, y)) log.inside++;
          if (phase === 'fight' && Math.hypot(x - circle.x, y - circle.y) > circle.radius) hurt(fighter, zone.harm, 0, 'empty');
        }
      }
      onStep({ now, fighters, frame });
    },
  };
};
