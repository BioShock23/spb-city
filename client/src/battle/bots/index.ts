import { isInAir } from '../../shared/air-mode.ts';
import { exchange, isEmpty } from '../../weapon/pack.ts';
import { collect, packOf, wantedFrom } from './belongings.ts';
import { createBot, motionOf } from './bot.ts';
import { createBrain } from './brain.ts';
import { createChance } from './chance.ts';
import { createBotCrates } from './crates.ts';
import { createFighters } from './fighters.ts';
import { isGun, isReloading, pull, startsBurst } from './gun.ts';
import { createFlow } from './flow.ts';
import { createGround } from './ground.ts';
import { chooseSpot, chooseSpotByCrate, fall, glide, jumpMoment } from './landing.ts';
import { aimRays, chestOf, hitChance } from './marksmanship.ts';
import { createPaths } from './paths.ts';
import { createCovers } from './cover.ts';
import { createRides } from './rides.ts';
import { createAim, isInSight } from './senses.ts';
import { createWalk, headingTo, turnTo } from './walk.ts';
import type { Game } from '../../engine/page/boot/startup/game-object.ts';
import type { Link } from '../../net/link.ts';
import type { Bot as SentBot, Circle, Fired, Flight, Lifted, Parked, ServerMessage, Stock } from '../../net/protocol.ts';
import type { Health } from '../../player/health.ts';
import type { PackedCrate } from '../../weapon/crates/grid.ts';
import type { Ballistics } from '../../world/ballistics.ts';
import type { BattleRound } from '../round.ts';
import type { Bot } from './bot.ts';
import type { Brain, Noise, Scene } from './brain.ts';
import type { BotCrates, BotGrid } from './crates.ts';
import type { Fighter } from './fighters.ts';
import type { Flow } from './flow.ts';
import type { Ground } from './ground.ts';
import type { Paths } from './paths.ts';
import type { Rides } from './rides.ts';
import type { Walk } from './walk.ts';
import type { WeaponName } from '../../weapon/catalog.ts';

export type Bots = ReturnType<typeof startBots>;

/** что боты отправляют серверу */
export type BotLink = Pick<Link, 'lead' | 'botShoot' | 'botLift' | 'botBoard' | 'botPark' | 'botPack'>;

interface BotParts {
  round: BattleRound;
  net: { link?: BotLink | null };
  now: () => number;
  weapon?: { world: Pick<Ballistics, 'trace'> } | null;
  health?: { state: Pick<Health['state'], 'value'> } | null;
  random?: () => number;
  grid?: BotGrid;
  /** раз в сколько миллисекунд рассказывать серверу о движении */
  tellEvery?: number;
}

/** карта вокруг боя и всё, что по ней работает */
interface Town {
  ground: Ground;
  paths: Paths;
  crates: BotCrates;
  flow: Flow;
  rides: Rides;
  brain: Brain;
  walk: Walk;
}

type Places = Map<number, Fighter>;

type Receivers = { [Kind in ServerMessage['type']]?: (message: Extract<ServerMessage, { type: Kind }>) => unknown };

const TELL_EVERY = 100;
const THINK_EVERY: [from: number, to: number] = [170, 290];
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

const emptyScene: Scene = { fighters: [], others: [], claimed: new Set(), noises: [], hunters: () => 0, zone: null, circle: null, peaceful: true };

/**
 * Боты, которых ведёт этот браузер. Список присылает сервер (herd), остальные игроки видят ботов как обычных людей.
 * random и grid подменяют тесты и сборка: генератор случайных чисел и сетку ящиков.
 */
export const startBots = (game: Game, { round, net, now: clock, weapon, health, random = Math.random, grid, tellEvery = TELL_EVERY }: BotParts) => {
  const chance = createChance(random);
  const fighters = createFighters(game, { round, health });
  const aim = createAim(weapon?.world);
  const bots = new Map<number, Bot>();
  const stocks = new Map<number, Stock>();
  let town: Town | null = null;
  let scene = emptyScene;
  let noises: Noise[] = [];
  const cars = new Map<number, Parked>();
  let parked: Parked[] = [];
  let [turn, told, refreshed] = [0, 0, 0];

  const send = <Name extends keyof BotLink>(name: Name, ...values: Parameters<BotLink[Name]>) => (net.link as Record<Name, (...values: unknown[]) => void> | undefined)?.[name](...values);

  /** Карта и ящики строятся один раз на бой, вокруг первого круга. */
  const settle = () => {
    const { zone, camp } = round.data!;
    const middle = zone.from.radius > 0 ? zone.from : camp;
    if (town && Math.hypot(town.ground.middle.x - middle.x, town.ground.middle.y - middle.y) < MOVED && middle.radius <= town.ground.middle.radius) return;
    const ground = createGround(game, middle);
    const paths = createPaths(ground);
    const crates = createBotCrates(game, ground, [...stocks.values()], grid);
    const flow = createFlow(ground);
    const take = (bot: Bot, { number, pack }: PackedCrate) => send('botLift', bot.id, { number, pack: wantedFrom(bot, pack), left: bot.gun ? bot.weapon : 'empty' });
    const rides = createRides({ game, ground, cars, board: ({ id }, number) => send('botBoard', id, number), park: ({ id }, { x, y, height, yaw }) => send('botPark', id, { x, y, height, yaw }) });
    town = {
      ground, paths, crates, flow, rides,
      brain: createBrain({ ground, paths, flow, chance, crates, rides, take, covers: createCovers({ ground, slide: game.collideWithParkedCars, cars: () => parked, chance }) }),
      walk: createWalk({ ground, slide: game.collideWithParkedCars, cars: () => parked }),
    };
    for (const bot of bots.values()) Object.assign(bot, { goal: null, path: [], ticket: null, spot: null, car: 0, boards: 0 });
  };

  const look = (now: number) => {
    noises = noises.filter(({ until }) => until > now);
    const { phase, data } = round as BattleRound & { data: NonNullable<BattleRound['data']> };
    const others = [...bots.values()];
    const all = fighters.all(bots, now);
    const hunted = new Map<number, number>();
    for (const { target } of others) hunted.set(target, (hunted.get(target) ?? 0) + 1);
    const gathering = phase === 'gathering';
    scene = {
      others, noises, fighters: all,
      claimed: new Set(others.filter(({ goal }) => goal?.crate).map(({ goal }) => town!.crates.keyOf(goal!.crate!))),
      hunters: (id) => hunted.get(id) ?? 0,
      zone: phase === 'fight' ? data.zone : phase === 'flight' ? { ...data.zone, to: data.zone.from } : null,
      circle: gathering ? data.camp : phase === 'fight' ? round.circle(now) : data.zone.from,
      peaceful: gathering || phase === 'over',
    };
    return new Map(all.map((fighter) => [fighter.id, fighter]));
  };

  const landing = (circle: Circle, { share, flight }: { share?: number; flight?: Flight } = {}) => {
    const taken = [...bots.values()].filter(({ spot }) => spot).map(({ spot }) => spot!);
    const search = { circle, taken, ground: town!.ground, chance, share, flight, crates: town!.crates.full().filter(({ weapon: kind }) => isGun(kind)) };
    return chooseSpotByCrate(search) ?? chooseSpot(search);
  };

  const ride = (bot: Bot, now: number) => {
    const plane = round.plane(now);
    if (plane) Object.assign(bot, { x: plane.x, y: plane.y, height: plane.height, yaw: plane.yaw, pitch: 0 });
    const late = plane && now > round.data!.flight.until - LATE;
    if (!bot.jumps && plane && (town!.crates.ready || late)) {
      bot.spot ??= landing(round.data!.zone.from, { flight: round.data!.flight }) ?? landing(round.data!.zone.from);
      if (bot.spot) bot.jumps = Math.max(jumpMoment(round.data!.flight, bot.spot, chance), late ? 0 : now + chance.between(0, 2500));
    }
    const thrown = round.phase === 'fight' || (plane && now > round.data!.flight.until - 400);
    if (thrown || (bot.jumps && now >= bot.jumps)) bot.mode = 'fall';
  };

  const fly = (bot: Bot, dt: number) => {
    const floor = game.ground(bot.x, bot.y, 0) ?? 0;
    const above = bot.height - floor;
    bot.spot ??= landing({ x: bot.x, y: bot.y, radius: Math.max(40, above) }, { share: 1 }) ?? { x: bot.x, y: bot.y };
    if (bot.mode === 'fall') {
      if (fall(bot, bot.spot, floor, bot.character.boldness, dt)) bot.mode = 'glide';
      return;
    }
    if (!glide(bot, bot.spot, floor, dt)) return;
    Object.assign(bot, { mode: 'walk', drop: undefined, spot: null, goal: null, path: [], waits: 0, pitch: 0 });
  };

  /** Куда смотреть: на цель, на шум, по ходу или по сторонам. */
  const face = (bot: Bot, target: Fighter | undefined, way: number | null, now: number, dt: number) => {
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

  const stride = (bot: Bot, dt: number, now: number, places: Places) => {
    if (bot.mode === 'plane') return ride(bot, now);
    if (isInAir(bot.mode)) return fly(bot, dt);
    if (bot.mode === 'car') {
      const leg = town!.rides.step(bot, dt, scene.fighters, now);
      if (leg !== 'driving') town!.brain.alight(bot, leg, now);
      return;
    }
    if (bot.mode !== 'walk') return;
    const pace = round.phase === 'gathering' ? GATHERING_PACE : bot.pace;
    let way: number | null = null;
    if (bot.footing) {
      way = town!.walk.stepTo(bot, bot.footing, pace, dt);
      if (way === null) bot.footing = null;
    } else if (now >= bot.waits || bot.path.length) way = town!.walk.follow(bot, pace, dt);
    town!.walk.keepApart(bot, scene.others, dt);
    bot.off = face(bot, places.get(bot.target), way, now, dt);
    bot.moving = way === null ? 0 : pace;
  };

  /** Точный луч дорогой, поэтому за кадр бывает не больше одного: free заканчивается на первом. */
  const shoot = (bot: Bot, places: Places, now: number, free: boolean) => {
    const target = places.get(bot.target);
    if (!bot.gun || bot.mode !== 'walk' || !target || bot.stance !== 'stand' || now < bot.ready || now - bot.seen > 700 || bot.off > AIMED || isReloading(bot.gun, now) || now < bot.gun.next) return false;
    if (!isInSight(town!.ground, bot, target)) return false;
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
    const hit = hitChance({ weapon: bot.weapon as WeaponName, skill: bot.character.skill, distance, speed: Math.hypot(target.vx, target.vy), pace: bot.moving, aimed: now - bot.ready, human: target.human });
    send('botShoot', bot.id, { weapon: bot.weapon, quiet: false, rays: aimRays({ from: bot, target, weapon: bot.weapon as WeaponName, chance, hit }) });
    return traced;
  };

  const adopt = (list: readonly SentBot[]) => {
    const present = new Set(list.map(({ id }) => id));
    for (const [id, bot] of bots) if (!present.has(id)) drop(bot);
    for (const fresh of list) {
      const known = bots.get(fresh.id);
      if (known) known.health = fresh.health;
      else if (fresh.health > 0) bots.set(fresh.id, createBot(fresh, chance));
    }
  };

  const drop = (bot: Bot) => {
    if (bot.ticket) bot.ticket.dropped = true;
    bots.delete(bot.id);
  };

  const learnHealth = (id: number, left: number) => {
    const bot = bots.get(id);
    if (!bot) return;
    bot.health = left;
    if (left <= 0) drop(bot);
  };

  /** Выстрел с глушителем слышат только те, кто рядом, и тот, в кого попали. */
  const hear = ({ id, quiet, rays }: Fired) => {
    const shooter = bots.get(id) ?? fighters.place(id) ?? (id === round.own ? game.player : null);
    if (!shooter || !town) return;
    const now = clock();
    if (!quiet) noises.push({ x: shooter.x, y: shooter.y, until: now + NEWS });
    if (noises.length > 30) noises.shift();
    const reaches = (bot: Bot, struck: boolean) => struck || !quiet || Math.hypot(bot.x - shooter.x, bot.y - shooter.y) < QUIET_REACH;
    for (const bot of bots.values()) {
      const struck = rays.some(({ target }) => target === bot.id);
      if (bot.id !== id && (bot.mode === 'walk' || (struck && bot.mode === 'car')) && reaches(bot, struck)) town.brain.hear(bot, shooter, now, struck);
    }
  };

  /** Пустой got значит, что бота опередили. */
  const learnLifted = ({ number, by, pack: got, left }: Lifted) => {
    const stock = stocks.get(number);
    if (stock) {
      stock.pack = exchange(stock.pack, got, left);
      town?.crates.change(number, stock.pack);
    }
    const bot = bots.get(by);
    if (!bot) return;
    if (!isEmpty(got)) {
      collect(bot, got, clock());
      send('botPack', bot.id, packOf(bot));
    }
    bot.asked = 0;
    if (bot.goal?.crate) town!.brain.forget(bot, clock(), chance.between(200, 900));
  };

  /** Часы у каждого боя свои и идут с нуля, поэтому время из прошлого боя забывается целиком. */
  const reset = () => {
    bots.clear();
    stocks.clear();
    [town, scene, noises, parked] = [null, emptyScene, [], []];
    [turn, told, refreshed] = [0, 0, 0];
    cars.clear();
  };

  const RECEIVE: Receivers = {
    welcome: reset,
    /** Ящики приходят до боя, карта строится по ним. */
    crates({ crates: list }) {
      for (const stock of list) stocks.set(stock.number, { ...stock });
      town = null;
    },
    herd: ({ bots: list }) => adopt(list),
    snapshot: ({ neighbors }) => bots.size && neighbors.forEach(({ id, health: left }) => learnHealth(id, left)),
    died: ({ id }) => learnHealth(id, 0),
    placed: ({ id, place }) => place > 1 && learnHealth(id, 0),
    left: ({ id }) => learnHealth(id, 0),
    fired: hear,
    lifted: learnLifted,
    /** Сервер присылает только те машины, у которых что-то поменялось. */
    cars({ cars: list }) {
      for (const car of list) cars.set(car.number, car);
    },
    rammed({ target, ...push }) {
      const bot = bots.get(target);
      if (bot) town?.rides.shove(bot, push);
    },
  };

  const tell = (now: number) => {
    if (now - told < tellEvery) return;
    told = now;
    send('lead', [...bots.values()].map((bot) => ({ id: bot.id, motion: motionOf(bot, now) })));
  };

  return {
    /** Свои боты, для проверок. */
    bots,
    receive(message: ServerMessage) {
      fighters.receive(message);
      (RECEIVE as Record<string, ((message: ServerMessage) => unknown) | undefined>)[message.type]?.(message);
    },
    step(frame: number, dt: number) {
      if (!round.data || round.phase === 'over' && !bots.size) return;
      const now = clock();
      settle();
      turn++;
      town!.ground.prepare();
      town!.crates.step();
      if (!bots.size) return;
      if (now - refreshed > REFRESH_EVERY) {
        refreshed = now;
        town!.ground.refresh(turn);
      }
      town!.rides.settle(bots);
      parked = [...cars.values()].filter(({ driver }) => !driver);
      const places = look(now);
      const still = round.phase === 'over';
      let index = 0;
      let free = true;
      let thoughts = 0;
      for (const bot of [...bots.values()]) {
        bot.owed = Math.min(0.3, bot.owed + dt);
        if ((bot.mode === 'walk' || bot.mode === 'car') && now >= bot.thinks && thoughts < 3 && !still) {
          thoughts++;
          bot.thinks = now + chance.between(...THINK_EVERY);
          town!.brain.think(bot, scene, now);
        }
        if ((turn + index++) % MOVE_TURNS === 0) {
          if (!still) stride(bot, bot.owed, now, places);
          bot.owed = 0;
        }
        if (!still && !scene.peaceful && shoot(bot, places, now, free)) free = false;
      }
      if (scene.zone) {
        town!.flow.aim(scene.zone.to);
        town!.flow.step(WAVE);
      }
      town!.paths.step(NODES);
      tell(now);
    },
  };
};
