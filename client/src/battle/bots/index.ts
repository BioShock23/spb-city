// @ts-nocheck
import { equip, createBot, motionOf } from './bot.ts';
import { createBrain } from './brain.ts';
import { createChance } from './chance.ts';
import { createBotCrates } from './crates.ts';
import { createFighters } from './fighters.ts';
import { isReloading, pull, startsBurst } from './gun.ts';
import { createFlow } from './flow.ts';
import { createGround } from './ground.ts';
import { chooseSpot, glide, jumpMoment } from './landing.ts';
import { aimRays, chestOf, hitChance } from './marksmanship.ts';
import { createPaths } from './paths.ts';
import { createAim, isInSight } from './senses.ts';
import { createWalk, headingTo, turnTo } from './walk.ts';

const TELL_EVERY = 100;
const THINK_EVERY = [170, 290];
const MOVE_TURNS = 3;
const NODES = 700;
const WAVE = 1200;
const REFRESH_EVERY = 1500;
const AIMED = 0.14;
const NEWS = 4000;
const QUIET_REACH = 25;
const MOVED = 150;
const LATE = 5000;
const GATHERING_PACE = 1.6;

const emptyScene = { fighters: [], others: [], claimed: new Set(), noises: [], hunters: () => 0, zone: null, circle: null, peaceful: true };

/**
 * Боты, которых ведёт этот браузер. Список присылает сервер (herd), остальные игроки видят ботов как обычных людей.
 * random и grid подменяют тесты и сборка: генератор случайных чисел и сетку ящиков.
 */
export const startBots = (game, { round, net, now: clock, weapon, health, random = Math.random, grid }) => {
  const chance = createChance(random);
  const fighters = createFighters(game, { round, health });
  const aim = createAim(weapon?.world);
  const bots = new Map();
  const opened = [];
  let town = null;
  let scene = emptyScene;
  let noises = [];
  const cars = new Map();
  let parked = [];
  let [turn, told, refreshed] = [0, 0, 0];

  const send = (name: string, ...values) => net.link?.[name](...values);

  const remember = (cell) => {
    opened.push(cell);
    town?.crates.open(cell);
  };

  /** Карта и ящики строятся один раз на бой, вокруг первого круга. */
  const settle = () => {
    const { zone, camp } = round.data;
    const middle = zone.from.radius > 0 ? zone.from : camp;
    if (town && Math.hypot(town.ground.middle.x - middle.x, town.ground.middle.y - middle.y) < MOVED && middle.radius <= town.ground.middle.radius) return;
    const ground = createGround(game, middle);
    const paths = createPaths(ground);
    const crates = createBotCrates(game, ground, { grid, yards: round.tight });
    const flow = createFlow(ground);
    opened.forEach(crates.open);
    const take = (bot, { column, row }) => send('botTake', bot.id, { column, row });
    town = {
      ground, paths, crates, flow,
      brain: createBrain({ ground, paths, flow, chance, crates, take }),
      walk: createWalk({ ground, slide: game.collideWithParkedCars, cars: () => parked }),
    };
    for (const bot of bots.values()) Object.assign(bot, { goal: null, path: [], ticket: null, spot: null });
  };

  const look = (now: number) => {
    noises = noises.filter(({ until }) => until > now);
    const { phase, data } = round;
    const others = [...bots.values()];
    const all = fighters.all(bots, now);
    const hunted = new Map();
    for (const { target } of others) hunted.set(target, (hunted.get(target) ?? 0) + 1);
    const gathering = phase === 'gathering';
    scene = {
      others, noises, fighters: all,
      claimed: new Set(others.filter(({ goal }) => goal?.crate).map(({ goal }) => town.crates.keyOf(goal.crate))),
      hunters: (id) => hunted.get(id) ?? 0,
      zone: phase === 'fight' ? data.zone : phase === 'flight' ? { ...data.zone, to: data.zone.from } : null,
      circle: gathering ? data.camp : phase === 'fight' ? round.circle(now) : data.zone.from,
      peaceful: gathering || phase === 'over',
    };
    return new Map(all.map((fighter) => [fighter.id, fighter]));
  };

  const landing = (bot, circle, share?) => {
    const taken = [...bots.values()].filter(({ spot }) => spot).map(({ spot }) => spot);
    return chooseSpot({ circle, taken, ground: town.ground, chance, share });
  };

  const ride = (bot, now: number) => {
    const plane = round.plane(now);
    if (plane) Object.assign(bot, { x: plane.x, y: plane.y, height: plane.height, yaw: plane.yaw, pitch: 0 });
    const late = plane && now > round.data.flight.until - LATE;
    if (!bot.jumps && plane && (town.ground.ready || late)) {
      bot.spot ??= landing(bot, round.data.zone.from);
      if (bot.spot) bot.jumps = Math.max(jumpMoment(round.data.flight, bot.spot, chance), late ? 0 : now + chance.between(0, 2500));
    }
    const thrown = round.phase === 'fight' || (plane && now > round.data.flight.until - 400);
    if (thrown || (bot.jumps && now >= bot.jumps)) bot.mode = 'glide';
  };

  const fly = (bot, dt: number) => {
    const floor = game.ground(bot.x, bot.y, 0) ?? 0;
    const above = bot.height - floor;
    bot.spot ??= landing(bot, { x: bot.x, y: bot.y, radius: Math.max(40, above * 1.5) }, 1) ?? { x: bot.x, y: bot.y };
    if (!glide(bot, bot.spot, floor, dt)) return;
    Object.assign(bot, { mode: 'walk', spot: null, goal: null, path: [], waits: 0, pitch: 0 });
  };

  /** Куда смотреть: на цель, на шум, по ходу или по сторонам. */
  const face = (bot, target, way, now: number, dt: number) => {
    if (target && bot.gun && now - bot.seen < 900) {
      const off = turnTo(bot, headingTo(bot, target), dt);
      bot.pitch = Math.atan2(chestOf(target) - chestOf(bot), Math.hypot(target.x - bot.x, target.y - bot.y));
      return off;
    }
    bot.pitch *= 0.8;
    if (bot.alert && now < bot.alert.until && !(bot.pace > 5 && way !== null)) turnTo(bot, headingTo(bot, bot.alert), dt);
    else if (way !== null) turnTo(bot, way, dt);
    else turnTo(bot, bot.look, dt, 1.5);
    return Infinity;
  };

  const stride = (bot, dt: number, now: number, places) => {
    if (bot.mode === 'plane') return ride(bot, now);
    if (bot.mode === 'glide') return fly(bot, dt);
    if (bot.mode !== 'walk') return;
    const pace = round.phase === 'gathering' ? GATHERING_PACE : bot.pace;
    let way = null;
    if (bot.footing) {
      way = town.walk.stepTo(bot, bot.footing, pace, dt);
      if (way === null) bot.footing = null;
    } else if (now >= bot.waits || bot.path.length) way = town.walk.follow(bot, pace, dt);
    town.walk.keepApart(bot, scene.others, dt);
    bot.off = face(bot, places.get(bot.target), way, now, dt);
    bot.moving = way === null ? 0 : pace;
  };

  /** Точный луч дорогой, поэтому за кадр бывает не больше одного: free заканчивается на первом. */
  const shoot = (bot, places, now: number, free: boolean) => {
    const target = places.get(bot.target);
    if (!bot.gun || bot.mode !== 'walk' || !target || now < bot.ready || now - bot.seen > 700 || bot.off > AIMED || isReloading(bot.gun, now) || now < bot.gun.next) return false;
    if (!isInSight(town.ground, bot, target)) return false;
    let traced = false;
    if (startsBurst(bot.gun, now)) {
      if (!free) return false;
      traced = true;
      if (!aim.isFree(bot, target)) {
        bot.gun.next = now + chance.between(250, 500);
        return traced;
      }
    }
    if (!pull(bot.gun, now, chance)) return traced;
    const distance = Math.hypot(target.x - bot.x, target.y - bot.y);
    const hit = hitChance({ weapon: bot.weapon, skill: bot.character.skill, distance, speed: Math.hypot(target.vx, target.vy), pace: bot.moving, aimed: now - bot.ready, human: target.human });
    send('botShoot', bot.id, { weapon: bot.weapon, quiet: false, rays: aimRays({ from: bot, target, weapon: bot.weapon, chance, hit }) });
    return traced;
  };

  const adopt = (list) => {
    const present = new Set(list.map(({ id }) => id));
    for (const [id, bot] of bots) if (!present.has(id)) drop(bot);
    for (const fresh of list) {
      const known = bots.get(fresh.id);
      if (known) known.health = fresh.health;
      else if (fresh.health > 0) bots.set(fresh.id, createBot(fresh, chance));
    }
  };

  const drop = (bot) => {
    if (bot.ticket) bot.ticket.dropped = true;
    bots.delete(bot.id);
  };

  const learnHealth = (id, left: number) => {
    const bot = bots.get(id);
    if (!bot) return;
    bot.health = left;
    if (left <= 0) drop(bot);
  };

  /** Выстрел с глушителем слышат только те, кто рядом, и тот, в кого попали. */
  const hear = ({ id, quiet, rays }) => {
    const shooter = bots.get(id) ?? fighters.place(id) ?? (id === round.own ? game.player : null);
    if (!shooter || !town) return;
    const now = clock();
    if (!quiet) noises.push({ x: shooter.x, y: shooter.y, until: now + NEWS });
    if (noises.length > 30) noises.shift();
    const reaches = (bot, struck) => struck || !quiet || Math.hypot(bot.x - shooter.x, bot.y - shooter.y) < QUIET_REACH;
    for (const bot of bots.values()) {
      const struck = rays.some(({ target }) => target === bot.id);
      if (bot.id !== id && bot.mode === 'walk' && reaches(bot, struck)) town.brain.hear(bot, shooter, now, struck);
    }
  };

  const collect = ({ by, ...cell }) => {
    const bot = bots.get(by);
    const crate = town?.crates.at(cell);
    if (bot && crate) equip(bot, crate.weapon, clock());
    if (bot) Object.assign(bot, { asked: 0 });
    remember(cell);
    if (bot?.goal?.crate) town.brain.forget(bot, clock(), chance.between(200, 900));
  };

  /** Часы у каждого боя свои и идут с нуля, поэтому время из прошлого боя забывается целиком. */
  const reset = () => {
    bots.clear();
    opened.length = 0;
    [town, scene, noises, parked] = [null, emptyScene, [], []];
    [turn, told, refreshed] = [0, 0, 0];
    cars.clear();
  };

  const RECEIVE = {
    welcome(message) {
      reset();
      message.crates.forEach(remember);
    },
    herd: ({ bots: list }) => adopt(list),
    snapshot: ({ neighbors }) => bots.size && neighbors.forEach(({ id, health: left }) => learnHealth(id, left)),
    died: ({ id }) => learnHealth(id, 0),
    placed: ({ id, place }) => place > 1 && learnHealth(id, 0),
    left: ({ id }) => learnHealth(id, 0),
    fired: hear,
    taken: collect,
    /** Сервер присылает только те машины, у которых что-то поменялось. */
    cars({ cars: list }) {
      for (const car of list) cars.set(car.number, car);
      parked = [...cars.values()].filter(({ driver }) => !driver);
    },
  };

  const tell = (now: number) => {
    if (now - told < TELL_EVERY) return;
    told = now;
    send('lead', [...bots.values()].map((bot) => ({ id: bot.id, motion: motionOf(bot, now) })));
  };

  return {
    /** Свои боты и ящики, для проверок. */
    bots,
    crateAt: (cell) => town?.crates.at(cell),
    receive(message) {
      fighters.receive(message);
      RECEIVE[message.type]?.(message);
    },
    step(frame: number, dt: number) {
      if (!round.data || round.phase === 'over' && !bots.size) return;
      const now = clock();
      settle();
      turn++;
      town.ground.prepare();
      town.crates.step();
      if (!bots.size) return;
      if (now - refreshed > REFRESH_EVERY) {
        refreshed = now;
        town.ground.refresh(turn);
      }
      const places = look(now);
      const still = round.phase === 'over';
      let index = 0;
      let free = true;
      let thoughts = 0;
      for (const bot of [...bots.values()]) {
        bot.owed = Math.min(0.3, bot.owed + dt);
        if (bot.mode === 'walk' && now >= bot.thinks && thoughts < 3 && !still) {
          thoughts++;
          bot.thinks = now + chance.between(...THINK_EVERY);
          town.brain.think(bot, scene, now);
        }
        if ((turn + index++) % MOVE_TURNS === 0) {
          if (!still) stride(bot, bot.owed, now, places);
          bot.owed = 0;
        }
        if (!still && !scene.peaceful && shoot(bot, places, now, free)) free = false;
      }
      if (scene.zone) {
        town.flow.aim(scene.zone.to);
        town.flow.step(WAVE);
      }
      town.paths.step(NODES);
      tell(now);
    },
  };
};
