import { createRoads } from '../../road/roads.ts';
import { isInView } from './senses.ts';
import { createRide, createWheel } from './wheel.ts';
import type { Game } from '../../engine/page/boot/startup/game-object.ts';
import type { Road } from '../../engine/shared/city/decode/roads-and-water.ts';
import type { Circle, Park, Parked, Rammed } from '../../net/protocol.ts';
import type { Bot, Goal } from './bot.ts';
import type { Fighter } from './fighters.ts';
import type { Ground, Point } from './ground.ts';
import type { Ride } from './wheel.ts';

export type Rides = ReturnType<typeof createRides>;

interface RidesParts {
  game: Game;
  ground: Ground;
  /** общие машины боя по номерам */
  cars: Map<number, Parked>;
  board: (bot: Bot, number: number) => void;
  park: (bot: Bot, place: Park) => void;
}

const NARROWEST = 4;
const WIDEST_CLASS = 3;
const AROUND = 90;

const RUN = 5;
const DRIVE = 11;
const DETOUR = 1.35;
/** секунд на посадку, разгон и парковку */
const FUSS = 5;
/** ради меньшего выигрыша в секундах за руль не садится */
const WORTH = 3;
const LONGEST_ROUTE = 1200;
const FARTHEST_CAR = 100;
const SHORTEST = 70;
/** На охоту за человеком садятся охотнее. */
const HUNT = { shortest: 45, worth: -4 };
/** Машина под боком, чтобы давить прямо из перестрелки. */
const RAID = { car: 22, nearest: 14, farthest: 55 };
/** дальше от улицы цель на машине не достать */
const ROADSIDE = 55;
/** машину под рукой у человека не уводит */
const HUMAN_ROOM = 12;
/** ближе к машине пешком не подойти */
const DOOR = 3.4;
const PATIENCE = 2000;
const REST = 9000;
const ASIDE = [1.9, -1.9, 2.8, -2.8];
const LOOK = 45;
const SIZE = { car: 1.2, walker: 0.5 };
/** смелее этого людей на дороге не объезжает */
const RECKLESS = 0.5;
/** Таран: кто на него решится, на каком расстоянии, сколько мс гонится и отдыхает. */
const RAMS = { boldness: 0.2, nearest: 6, farthest: 70, lasts: 9000, rests: 2000 };

const { abs, cos, hypot, sin } = Math;
const distance = (a: Point, b: Point) => hypot(a.x - b.x, a.y - b.y);

const isNear = ({ points }: Road, { x, y, radius }: Circle) => {
  for (let i = 0; i < points.length; i += 2) if (hypot(points[i] - x, points[i + 1] - y) < radius + AROUND) return true;
  return false;
};

/** Боты и общие машины: стоит ли ехать, посадка с разрешения сервера, поездка и высадка. */
export const createRides = ({ game, ground, cars, board, park }: RidesParts) => {
  const streets = [...(game.city?.roads ?? [])].filter((road) => road.roadClass <= WIDEST_CLASS && road.w >= NARROWEST && isNear(road, ground.middle) && !game.shut(road));
  const roads = createRoads(streets);
  const wheel = createWheel({ game, roads, isOpen: ground.isOpen });

  const freeCar = (number: number) => {
    const car = cars.get(number);
    return car && !car.driver ? car : null;
  };

  const isByRoad = ({ x, y }: Point) => (roads.nearest(x, y, 2)?.away ?? Infinity) < ROADSIDE;

  /** Сколько секунд сбережёт машина, если по улицам от неё до цели столько метров. */
  const gain = (bot: Bot, car: Point, goal: Point, metres: number) => ((distance(bot, goal) - distance(bot, car)) * DETOUR) / RUN - FUSS - metres / DRIVE;

  const refuse = (bot: Bot, now: number) => Object.assign(bot, { car: 0, boards: 0, walks: now + REST });

  const giveBack = (bot: Bot, car: Parked, place: Park) => {
    cars.set(car.number, { ...car, ...place, driver: 0 });
    park(bot, place);
  };

  const sit = (bot: Bot, { x, y, height, yaw }: Parked) => Object.assign(bot, { mode: 'car', x, y, height, yaw, pitch: 0, boards: 0, path: [], footing: null, ride: createRide() });

  /** Место рядом с дверью, откуда можно уйти пешком. */
  const doorstep = ({ x, y, yaw, height }: Bot): Point & { height: number } | null => {
    const beside = ASIDE.map((aside) => ({ x: x + cos(yaw) * aside, y: y - sin(yaw) * aside })).find((spot) => ground.isConnected(spot.x, spot.y));
    const cell = beside ? -1 : ground.openCellNear(x, y);
    const spot = beside ?? (cell < 0 ? null : ground.placeOf(cell));
    const floor = spot && ground.heightAt(spot.x, spot.y, height);
    return spot && floor !== null ? { ...spot, height: floor! } : null;
  };

  /** Что рядом с машиной: other объезжает, машины ещё и не пускают. */
  const around = (bot: Bot, fighters: Fighter[]) => {
    const near = ({ x, y }: Point) => abs(x - bot.x) < LOOK && abs(y - bot.y) < LOOK;
    const solid: Point[] = [...cars.values()].filter((car) => !car.driver && near(car));
    const walkers: Point[] = [];
    for (const fighter of fighters) {
      if (fighter.id === bot.id || !near(fighter)) continue;
      if (fighter.mode === 'car') solid.push(fighter);
      else if (fighter.mode === 'walk' && !(fighter.human && bot.character.boldness > RECKLESS)) walkers.push(fighter);
    }
    return { solid, obstacles: [...solid.map(({ x, y }) => ({ x, y, size: SIZE.car })), ...walkers.map(({ x, y }) => ({ x, y, size: SIZE.walker }))] };
  };

  /** Человек, которого бот давит, пока до него прямая дорога. */
  const preyOf = (bot: Bot, ride: Ride, fighters: Fighter[], now: number) => {
    if (!ride.prey) return null;
    const prey = fighters.find(({ id }) => id === ride.prey);
    if (prey?.mode === 'walk' && now < ride.charges && ride.tries < 2 && distance(bot, prey) < RAMS.farthest * 1.2 && ground.isClear(bot, prey)) return prey;
    Object.assign(ride, { prey: 0, rests: now + RAMS.rests, tries: 0, jam: null });
    return null;
  };

  return {
    isCharging: ({ ride }: Bot) => Boolean(ride?.prey),
    /** Едет давить. False: не решился, далеко или мешает забор, дом, вода. */
    charge(bot: Bot, fighters: Fighter[], now: number) {
      const { ride, character } = bot;
      if (!ride || !bot.gun || ride.halts || now < ride.rests || character.boldness < RAMS.boldness) return false;
      const suits = (fighter: Fighter) => {
        const away = distance(bot, fighter);
        return fighter.human && fighter.mode === 'walk' && away > RAMS.nearest && away < RAMS.farthest && abs(fighter.height - bot.height) < 1.5 && isInView(bot, fighter) && ground.isClear(bot, fighter);
      };
      const prey = fighters.find(suits);
      if (!prey) return false;
      Object.assign(ride, { prey: prey.id, charges: now + RAMS.lasts, stuck: 0, tries: 0, jam: null });
      return true;
    },
    /** Номер машины, на которой до цели быстрее, или 0. */
    choose(bot: Bot, goal: Pick<Goal, 'kind' | 'x' | 'y'>, { others, fighters }: { others: Bot[]; fighters: Fighter[] }, now: number) {
      const { shortest, worth } = goal.kind === 'hunt' ? HUNT : { shortest: SHORTEST, worth: WORTH };
      if (now < bot.walks || !streets.length || distance(bot, goal) < shortest || !isByRoad(goal)) return 0;
      const claimed = new Set(others.filter((other) => other !== bot).map(({ car }) => car));
      const suits = (car: Parked) =>
        !car.driver && !claimed.has(car.number) && distance(bot, car) < FARTHEST_CAR && distance(car, goal) > shortest && gain(bot, car, goal, distance(car, goal)) > worth &&
        !fighters.some((fighter) => fighter.human && distance(fighter, car) < HUMAN_ROOM);
      const nearby = [...cars.values()].filter(suits);
      const route = nearby.length ? roads.lead(goal.x, goal.y, LONGEST_ROUTE) : null;
      if (!route) return 0;
      let [best, most] = [0, worth];
      for (const car of nearby) {
        const start = roads.nearest(car.x, car.y, 2);
        const saved = start ? gain(bot, car, goal, roads.distance(route, start)) : 0;
        if (saved > most) [best, most] = [car.number, saved];
      }
      return best;
    },
    /** Машина рядом, на которой можно сразу поехать на человека, или 0. */
    chooseForRaid(bot: Bot, enemy: Fighter, others: Bot[], now: number) {
      if (now < bot.walks || !enemy.human || enemy.mode !== 'walk' || bot.character.boldness < RAMS.boldness) return 0;
      const suits = (car: Parked) => {
        const away = distance(car, enemy);
        return !car.driver && distance(bot, car) < RAID.car && away > RAID.nearest && away < RAID.farthest && !others.some((other) => other !== bot && other.car === car.number) && ground.isClear(car, enemy);
      };
      return [...cars.values()].find(suits)?.number ?? 0;
    },
    /** Где стоит машина, к которой идёт бот, или null, если её уже заняли. */
    placeOf: (bot: Bot): Point | null => freeCar(bot.car),
    /** Идёт к машине. Просит сервер, как только дошёл. False: машина не досталась. */
    approach(bot: Bot, now: number) {
      const car = freeCar(bot.car);
      if (!car || (bot.boards && now - bot.boards > PATIENCE)) {
        refuse(bot, now);
        return false;
      }
      if (!bot.boards && distance(bot, car) < DOOR) {
        bot.boards = now;
        board(bot, car.number);
      }
      if (bot.boards) Object.assign(bot, { path: [], stuck: 0 });
      return true;
    },
    refuse,
    halt(bot: Bot) {
      if (bot.ride) bot.ride.halts = true;
    },
    /** Сверяет ботов с тем, кого сервер считает водителем. */
    settle(bots: Map<number, Bot>) {
      const driving = new Set<number>();
      for (const car of [...cars.values()]) {
        const bot = bots.get(car.driver);
        if (!bot) continue;
        driving.add(bot.id);
        if (bot.mode === 'car') bot.car = car.number;
        else if (bot.mode === 'walk' && bot.car === car.number) sit(bot, car);
        else giveBack(bot, car, car);
      }
      for (const bot of bots.values()) if (bot.mode === 'car' && !driving.has(bot.id)) Object.assign(bot, { mode: 'walk', car: 0, ride: null });
    },
    step(bot: Bot, dt: number, fighters: Fighter[], now: number) {
      bot.ride ??= createRide({ vx: bot.told?.vx, vy: bot.told?.vy });
      const { solid, obstacles } = around(bot, fighters);
      return wheel.step(bot, bot.ride, dt, obstacles, solid, preyOf(bot, bot.ride, fighters, now));
    },
    /** Выходит рядом с машиной. False: выйти некуда. */
    leave(bot: Bot, now: number) {
      const spot = doorstep(bot);
      if (!spot) {
        bot.ride = createRide();
        return false;
      }
      const { x, y, height, yaw } = bot;
      const car = cars.get(bot.car);
      if (car) giveBack(bot, car, { x, y, height, yaw });
      refuse(Object.assign(bot, spot, { mode: 'walk', ride: null }), now);
      return true;
    },
    /** В машину бота въехали. */
    shove(bot: Bot, { x, y, spin }: Pick<Rammed, 'x' | 'y' | 'spin'>) {
      if (!bot.ride) return;
      bot.ride.vx += x;
      bot.ride.vy += y;
      bot.ride.w += spin;
    },
  };
};
