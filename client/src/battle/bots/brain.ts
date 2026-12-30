import { handlingOf, isGun, isReloading, refill } from './gun.ts';
import { isUseful } from './belongings.ts';
import { chooseCrate, chooseFooting, chooseSpot, depthIn, mustMove } from './goals.ts';
import { spotTarget } from './senses.ts';
import type { Circle, Zone } from '../../net/protocol.ts';
import type { Bot, Goal } from './bot.ts';
import type { Chance } from './chance.ts';
import type { Cover, Covers } from './cover.ts';
import type { BotCrates } from './crates.ts';
import type { PackedCrate } from '../../weapon/crates/grid.ts';
import type { Fighter } from './fighters.ts';
import type { Flow } from './flow.ts';
import type { Wants } from './goals.ts';
import type { Ground, Point } from './ground.ts';
import type { BotGun } from './gun.ts';
import type { Paths } from './paths.ts';
import type { Rides } from './rides.ts';
import type { Leg } from './wheel.ts';

export type Brain = ReturnType<typeof createBrain>;

/** шум выстрела, который ещё помнят */
export type Noise = Point & { until: number };

/** что происходит вокруг ботов в этом кадре */
export interface Scene {
  fighters: Fighter[];
  /** свои боты */
  others: Bot[];
  /** ключи ящиков, к которым уже идут */
  claimed: Set<string>;
  noises: Noise[];
  /** сколько ботов целится в этого бойца */
  hunters: (id: number) => number;
  zone: Zone | null;
  circle: Circle | null;
  peaceful: boolean;
}

interface BrainParts {
  ground: Ground;
  paths: Paths;
  flow: Flow;
  chance: Chance;
  crates: BotCrates;
  rides: Rides;
  covers: Covers;
  /** просит у сервера то, что боту нужно из ящика */
  take: (bot: Bot, crate: PackedCrate) => void;
}

type NewGoal = Omit<Goal, 'since'>;

const REMEMBERS = 3500;
const LOST = 1300;
const HURT = 45;
/** Ближе безоружный врага к себе не подпускает. */
const SCARED = 25;
/** Пока так близко есть безоружный, ящики достаются ему. */
const NEEDY = 200;
const RUN = 5.6;
const STUCK = 1.3;
const LOOT_REACH = 1.6;
/** До какой стадии круга боты собирают вещи охотнее, чем воюют, и насколько ленятся самые нежадные. */
const CALM_STAGE = 2;
const PICKY = 0.4;
const ASK_TIME = 2000;
const RETHINK = 9000;
const RETRY = 900;
const HEARING = 75;
const DEAF = 3500;
/** Как охотно смелый водитель останавливается ради врага, за одно решение. */
const STOPS = 0.4;
const STOP_REACH = 45;
/** Слышит ли смелый бот в чужом выстреле приглашение. */
const CURIOUS = 0.35;
/** Охота на человека: из какой дали идут, сколько ботов сразу и насколько неточно знают место. */
const PROWL = { reach: 260, crowd: 4, blur: 22 };
/** Укрытие: сколько мс сидит, сколько стреляет, как часто ищет новое и сколько ждёт пропавшего врага. */
const HIDES: [from: number, to: number] = [700, 1500];
const PEEKS: [from: number, to: number] = [1500, 2800];
const SEARCH_EVERY = 1100;
const WAITS = 4500;
const AT_COVER = 1;
/** Как охотно смелый бросает перестрелку ради машины, за одно решение, и сколько мс до неё бежит. */
const RAID = 0.12;
const RAID_TIME = 7000;

const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);

/**
 * Решения бота, несколько раз в секунду. Меняет только самого бота: goal, куда и зачем идёт, target, в кого целится,
 * footing, куда шагает в бою, pace, с какой скоростью. Ходьбой, стрельбой и связью занимаются соседние части.
 */
export const createBrain = ({ ground, paths, flow, chance, crates, rides, covers, take }: BrainParts) => {
  const dropTicket = (bot: Bot) => {
    if (bot.ticket) bot.ticket.dropped = true;
    bot.ticket = null;
  };

  const mustLeave = (bot: Bot, { zone, circle }: Pick<Scene, 'zone' | 'circle'>, now: number) => mustMove(bot, zone, circle, now, zone && flow.distance(bot.x, bot.y));

  /** К новому кругу все идут по общей карте дорог, она знает мосты и обходы. */
  const goInside = (bot: Bot, scene: Scene & { zone: Zone }, now: number) => {
    const { to } = scene.zone;
    const depth = to.radius - depthIn(to, chance);
    const path = flow.path(bot, ({ x, y }) => Math.hypot(x - to.x, y - to.y) < depth);
    if (!path) return false;
    const goal: NewGoal = { kind: 'zone', ...(path.at(-1) ?? { x: bot.x, y: bot.y }) };
    if (bot.mode === 'car' || rides.choose(bot, goal, scene, now)) go(bot, goal, now, scene);
    else {
      dropTicket(bot);
      Object.assign(bot, { goal: { ...goal, since: now }, path, stuck: 0, car: 0 });
    }
    return true;
  };

  /** Со scene бот может сначала пойти к машине, если на ней быстрее. За рулём пешая дорога не нужна. */
  const go = (bot: Bot, goal: NewGoal, now: number, scene?: Scene) => {
    dropTicket(bot);
    Object.assign(bot, { goal: { ...goal, since: now }, path: [], stuck: 0 });
    if (bot.mode === 'car') return;
    bot.car = scene ? rides.choose(bot, goal, scene, now) : 0;
    bot.ticket = paths.ask(bot, rides.placeOf(bot) ?? goal);
  };

  const forget = (bot: Bot, now: number, wait = 0) => {
    dropTicket(bot);
    if (bot.goal?.crate) bot.avoided.add(crates.keyOf(bot.goal.crate));
    Object.assign(bot, { goal: null, path: [], stuck: 0, waits: now + wait });
    if (bot.mode !== 'car') Object.assign(bot, { car: 0, boards: 0 });
  };

  /** Дорога нашлась или нет. */
  const readTicket = (bot: Bot, now: number) => {
    if (!bot.ticket?.ready) return;
    const { path } = bot.ticket;
    bot.ticket = null;
    const crate = bot.car ? null : bot.goal?.crate;
    if (path) bot.path = path;
    else if (crate) {
      bot.unreachable.add(crates.keyOf(crate));
      forget(bot, now);
    } else forget(bot, now, RETRY);
  };

  const notice = (bot: Bot, scene: Scene, now: number) => {
    const seen = spotTarget(bot, scene.fighters, { ground, hunters: scene.hunters });
    if (seen) {
      if (seen.id !== bot.target) Object.assign(bot, { target: seen.id, ready: now + chance.between(...bot.character.reaction) * 1000, clear: false });
      else if (now - bot.seen > LOST) bot.ready = now + chance.between(...bot.character.reaction) * 600;
      Object.assign(bot, { seen: now, last: { x: seen.x, y: seen.y } });
    } else if (bot.target && now - bot.seen > REMEMBERS) bot.target = 0;
    return seen;
  };

  /** Дошёл до ящика: просит у сервера нужное и ждёт ответа. */
  const reachCrate = (bot: Bot, now: number) => {
    const { crate } = bot.goal as Required<Goal>;
    if (!isUseful(bot, crate.pack)) return forget(bot, now);
    if (!bot.asked) {
      bot.asked = now;
      take(bot, crate);
    } else if (now - bot.asked > ASK_TIME) {
      bot.asked = 0;
      forget(bot, now);
    }
  };

  const arrive = (bot: Bot, now: number) => {
    const { kind } = bot.goal!;
    if (kind === 'crate') return reachCrate(bot, now);
    forget(bot, now, kind === 'roam' ? chance.between(300, 4500) : 0);
    bot.look = bot.yaw + chance.between(-2, 2);
  };

  /** Пока круг просторный, все пылесосят карту, под конец ящики важны только жадным и плохо вооружённым. */
  const wantsCrate = (bot: Bot, zone: Zone | null) => {
    const { greed } = bot.character;
    if ((zone?.stage ?? 0) <= CALM_STAGE) return chance.happens(1 - (1 - greed) * PICKY);
    return chance.happens(greed * (handlingOf(bot.weapon)!.rank < 4 ? 1 : 0.5));
  };

  /** Место неподалёку от ближайшего человека. Точного бот не знает, иначе от него не спрятаться. */
  const trail = (bot: Bot, { fighters, others, zone, circle }: Scene) => {
    if (!zone?.stage) return null;
    let [prey, least]: [Fighter | null, number] = [null, PROWL.reach];
    for (const fighter of fighters) {
      const away = distance(bot, fighter);
      if (!fighter.human || away > least || (circle && distance(fighter, circle) > circle.radius)) continue;
      const hunters = others.filter((other) => other !== bot && (other.target === fighter.id || (other.goal?.kind === 'hunt' && distance(other.goal, fighter) < PROWL.blur * 2)));
      if (hunters.length < PROWL.crowd) [prey, least] = [fighter, away];
    }
    if (!prey) return null;
    for (let i = 0; i < 6; i++) {
      const spot = chance.inside({ x: prey.x, y: prey.y, radius: PROWL.blur }, 1);
      if (ground.isConnected(spot.x, spot.y)) return spot;
    }
    return null;
  };

  /** Без оружия важнее всего ящик, даже когда пора в новый круг: тогда годится только тот, что внутри него или по дороге. */
  const seekGun = (bot: Bot, scene: Scene, now: number) => {
    const { zone, circle, claimed } = scene;
    const target = mustLeave(bot, scene, now) ? zone?.to : circle;
    const inside = (spot: Point) => !target || distance(spot, target) < target.radius;
    const full = crates.full().filter((crate) => isGun(crate.weapon) && inside(crate) && !bot.unreachable.has(crates.keyOf(crate)));
    const search = { zone, danger: scene.noises, farthest: Infinity };
    const crate = chooseCrate(bot, full, { ...search, claimed }) ?? chooseCrate({ ...bot, avoided: new Set() }, full, { ...search, claimed: new Set() });
    if (crate) go(bot, { kind: 'crate', x: crate.x, y: crate.y, crate }, now, scene);
    else bot.unreachable.clear();
    return Boolean(crate);
  };

  const chooseGoal = (bot: Bot, scene: Scene, now: number) => {
    const { zone, circle, others } = scene;
    const next = zone?.to ?? circle;
    if (!bot.gun && seekGun(bot, scene, now)) return;
    if (mustLeave(bot, scene, now)) {
      if (zone && goInside(bot, scene as Scene & { zone: Zone }, now)) return;
      const spot = chooseSpot(bot, next!, { ground, chance, others, near: 0 });
      if (spot) return go(bot, { kind: 'zone', ...spot }, now, scene);
    }
    if (bot.gun && wantsCrate(bot, zone)) {
      const needy = others.some((other) => !other.gun && distance(other, bot) < NEEDY);
      const useful = crates.full().filter((crate) => isUseful(bot, crate.pack) && !(needy && isGun(crate.weapon)));
      const crate = chooseCrate(bot, useful, { zone, claimed: scene.claimed, farthest: 220 });
      if (crate) return go(bot, { kind: 'crate', x: crate.x, y: crate.y, crate }, now, scene);
    }
    const prey = bot.gun && chance.happens(bot.character.boldness + 0.15) ? trail(bot, scene) : null;
    if (prey) return go(bot, { kind: 'hunt', ...prey }, now, scene);
    const spot = next && chooseSpot(bot, next, { ground, chance, others });
    if (spot) go(bot, { kind: 'roam', ...spot }, now, scene);
    else bot.waits = now + RETRY;
  };

  /** Ящик не останется за кругом, пока бот до него бежит. */
  const isFetching = ({ goal }: Bot, { zone, circle }: Scene, now: number) => {
    const target = now - goal!.since > RETHINK ? zone?.to : circle;
    return !target || distance(goal!, target) < target.radius;
  };

  const isStale = (bot: Bot, scene: Scene, now: number) => {
    const { goal } = bot as { goal: Goal };
    if (bot.stuck > STUCK) return true;
    if (goal.kind === 'crate' && !bot.asked && !isUseful(bot, goal.crate!.pack)) return true;
    if (goal.kind === 'crate' && !bot.gun && isFetching(bot, scene, now)) return false;
    if (goal.kind === 'zone') return !scene.zone || distance(goal, scene.zone.to) > scene.zone.to.radius;
    return now - goal.since > RETHINK && mustLeave(bot, scene, now);
  };

  const uncover = (bot: Bot) => Object.assign(bot, { cover: null, hiding: false, stance: 'stand' });

  const travel = (bot: Bot, scene: Scene, now: number) => {
    uncover(bot);
    bot.footing = null;
    readTicket(bot, now);
    if (bot.goal && isStale(bot, scene, now)) {
      bot.side = -bot.side;
      forget(bot, now);
    }
    if (!bot.goal) {
      if (now < bot.waits && !mustLeave(bot, scene, now)) return;
      return chooseGoal(bot, scene, now);
    }
    if (bot.car) {
      bot.pace = RUN;
      if (!rides.approach(bot, now)) go(bot, bot.goal, now);
      return;
    }
    const reach = bot.goal.kind === 'crate' ? LOOT_REACH : 2;
    if (!bot.ticket && (distance(bot, bot.goal) < reach || !bot.path.length)) arrive(bot, now);
    if (bot.goal) bot.pace = bot.goal.kind === 'zone' || bot.goal.kind === 'crate' || !bot.gun ? RUN : bot.character.pace;
  };

  const stepAside = (bot: Bot, enemy: Fighter, scene: Scene, now: number, wants: Wants) => {
    if (bot.footing && now < bot.shifts && distance(bot, bot.footing) > 0.7) return;
    bot.footing = chance.happens(wants.cover || wants.flee ? 1 : 0.8) ? chooseFooting(bot, enemy, { ground, chance, circle: scene.circle, others: scene.others, wants }) : null;
    bot.shifts = now + chance.between(600, 1700);
  };

  /** Прячется и выглядывает по очереди. Перезаряжается всегда в укрытии. */
  const useCover = (bot: Bot, cover: Cover, now: number) => {
    const reloading = bot.gun && isReloading(bot.gun, now);
    const { boldness } = bot.character;
    if (!bot.hiding && (reloading || now >= bot.shifts)) Object.assign(bot, { hiding: true, shifts: now + chance.between(...HIDES) * (bot.health < HURT ? 1.6 : 1.3 - boldness * 0.6) });
    else if (bot.hiding && !reloading && now >= bot.shifts) Object.assign(bot, { hiding: false, shifts: now + chance.between(...PEEKS) * (0.8 + boldness * 0.5) });
    const spot = bot.hiding ? cover.hide : cover.peek;
    const there = distance(bot, spot) < AT_COVER;
    Object.assign(bot, { footing: there && distance(bot, spot) < 0.3 ? null : spot, pace: 4.6, stance: cover.low && bot.hiding && there ? 'crouch' : 'stand' });
  };

  /** Укрытие рядом, если боту оно сейчас нужно. Наглые чаще прут напролом. */
  const takeCover = (bot: Bot, enemy: Fighter, scene: Scene, now: number, needs: boolean) => {
    if (bot.cover && covers.holds(bot.cover, enemy)) return bot.cover;
    if (now < bot.searches) return null;
    uncover(bot);
    bot.searches = now + SEARCH_EVERY;
    if (!needs && !chance.happens(1.1 - bot.character.boldness * 0.7)) return null;
    bot.cover = covers.find(bot, enemy, scene);
    if (bot.cover) Object.assign(bot, { hiding: needs, shifts: now + chance.between(...PEEKS) });
    return bot.cover;
  };

  /** Врага не видно из укрытия: держит угол и ждёт. */
  const hold = (bot: Bot, now: number) => {
    bot.look = Math.atan2(bot.last!.x - bot.x, bot.last!.y - bot.y);
    useCover(bot, bot.cover!, now);
  };

  const raid = (bot: Bot, enemy: Fighter, scene: Scene, now: number) => {
    const car = chance.happens(bot.character.boldness * RAID) ? rides.chooseForRaid(bot, enemy, scene.others, now) : 0;
    if (!car) return false;
    dropTicket(bot);
    Object.assign(bot, { goal: { kind: 'hunt', x: enemy.x, y: enemy.y, since: now }, path: [], stuck: 0, car, raids: now + RAID_TIME });
    bot.ticket = paths.ask(bot, rides.placeOf(bot)!);
    return true;
  };

  const fight = (bot: Bot, enemy: Fighter, scene: Scene, now: number) => {
    const { character, gun } = bot as Bot & { gun: BotGun };
    const { reach } = handlingOf(gun.weapon)!;
    const gap = distance(bot, enemy);
    const weak = bot.health < HURT && character.boldness < 0.6;
    const cover = (isReloading(gun, now) && character.boldness < 0.8) || (weak && chance.happens(0.6));
    if (gap > reach && !cover) {
      if (character.boldness > 0.4 || now < bot.angry) {
        if (bot.goal?.kind !== 'hunt' || distance(bot.goal, enemy) > 15) go(bot, { kind: 'hunt', x: enemy.x, y: enemy.y }, now);
        readTicket(bot, now);
        uncover(bot);
        Object.assign(bot, { footing: null, pace: 4.6 });
        return;
      }
      return travel(bot, scene, now);
    }
    if (bot.goal && bot.goal.kind !== 'crate') forget(bot, now);
    const shelter = takeCover(bot, enemy, scene, now, cover);
    if (shelter) return useCover(bot, shelter, now);
    bot.stance = 'stand';
    stepAside(bot, enemy, scene, now, cover ? { cover: true } : { distance: Math.max(5, reach * character.spacing * 0.6) });
    bot.pace = cover ? 4.8 : 2.4 + character.boldness;
  };

  /** Ящик ближе к боту, чем к врагу: бежать к нему полезнее, чем от врага. */
  const isCloserToCrate = (bot: Bot, enemy: Fighter) => Boolean(bot.goal?.crate) && distance(bot, bot.goal!) < distance(enemy, bot.goal!);

  const flee = (bot: Bot, enemy: Fighter, scene: Scene, now: number) => {
    uncover(bot);
    stepAside(bot, enemy, scene, now, { flee: true });
    bot.pace = RUN;
  };

  /** За рулём: едет к цели и давит людей. Ради врага останавливается, если смелый или в него уже попали. */
  const cruise = (bot: Bot, scene: Scene, now: number) => {
    const enemy = scene.peaceful ? null : notice(bot, scene, now);
    const outside = scene.circle && distance(bot, scene.circle) > scene.circle.radius;
    if (bot.gun && !bot.target) refill(bot.gun, now);
    if (rides.isCharging(bot)) return;
    if (!scene.peaceful && !outside && rides.charge(bot, scene.fighters, now)) return;
    if (enemy && bot.gun && !outside && distance(bot, enemy) < Math.min(STOP_REACH, handlingOf(bot.weapon)!.reach)) {
      const calm = bot.goal?.kind === 'zone' ? 0 : bot.character.boldness * STOPS;
      if (now < bot.angry || chance.happens(calm)) return rides.halt(bot);
    }
    if (bot.goal && isStale(bot, scene, now)) forget(bot, now);
    if (!bot.goal) chooseGoal(bot, scene, now);
    if (!bot.goal) rides.halt(bot);
  };

  /** Цель скрылась: смелые идут туда, где видели её в последний раз, остальные ждут за углом. */
  const chase = (bot: Bot, scene: Scene, now: number) => {
    if (bot.goal?.kind === 'hunt' || now < bot.waits) return travel(bot, scene, now);
    if (now - bot.seen > LOST && !bot.decided) {
      bot.decided = true;
      if (chance.happens(bot.character.boldness + 0.15)) return go(bot, { kind: 'hunt', ...bot.last! }, now);
      bot.waits = now + chance.between(800, 2600);
    }
    return travel(bot, scene, now);
  };

  return {
    think(bot: Bot, scene: Scene, now: number) {
      if (bot.mode === 'car') return cruise(bot, scene, now);
      const enemy = scene.peaceful ? null : notice(bot, scene, now);
      const outside = scene.circle && distance(bot, scene.circle) > scene.circle.radius;
      if (enemy) bot.decided = false;
      if (bot.car && now < bot.raids) return travel(bot, scene, now);
      if (enemy && !outside) {
        if (bot.gun && raid(bot, enemy, scene, now)) return;
        if (bot.gun) return fight(bot, enemy, scene, now);
        if (distance(bot, enemy) < SCARED && !isCloserToCrate(bot, enemy)) return flee(bot, enemy, scene, now);
      }
      if (bot.gun && !bot.target) refill(bot.gun, now);
      if (bot.gun && bot.target && bot.cover && !outside && now - bot.seen < WAITS) return hold(bot, now);
      if (bot.gun && bot.target && !outside) return chase(bot, scene, now);
      travel(bot, scene, now);
    },
    /** Услышал выстрел: оборачивается, смелый идёт посмотреть. */
    hear(bot: Bot, noise: Point, now: number, hit: boolean) {
      const away = distance(bot, noise);
      if (!hit && (bot.target || away > HEARING || now < bot.deaf)) return;
      bot.deaf = now + DEAF;
      Object.assign(bot, { alert: { x: noise.x, y: noise.y, until: now + 2200 }, angry: hit ? now + 5000 : bot.angry });
      const free = bot.mode === 'walk' && bot.gun && !bot.target && bot.goal?.kind !== 'zone' && bot.goal?.kind !== 'hunt';
      if (free && chance.happens(bot.character.boldness * (hit ? 1 : CURIOUS))) go(bot, { kind: 'hunt', x: noise.x, y: noise.y }, now);
    },
    /** Приехал или застрял: выходит и дальше идёт пешком. */
    alight(bot: Bot, leg: Leg, now: number) {
      const out = rides.leave(bot, now);
      if (out && bot.goal && leg === 'arrived') go(bot, bot.goal, now);
      else forget(bot, now);
    },
    go,
    forget,
  };
};
