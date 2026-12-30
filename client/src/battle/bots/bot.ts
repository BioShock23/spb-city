import { isInAir } from '../../shared/air-mode.ts';
import { wrapAngle } from '../../shared/angles.ts';
import { characterOf } from './characters.ts';
import { createGun, isGun } from './gun.ts';
import type { Mode, Module, Motion, Stance, Weapon } from '../../net/protocol.ts';
import type { Bot as SentBot } from '../../net/protocol.ts';
import type { Chance } from './chance.ts';
import type { Character } from './characters.ts';
import type { Cover } from './cover.ts';
import type { PackedCrate } from '../../weapon/crates/grid.ts';
import type { Point } from './ground.ts';
import type { BotGun } from './gun.ts';
import type { Ticket } from './paths.ts';
import type { Ride } from './wheel.ts';

/** куда и зачем идёт; crate: за каким ящиком */
export interface Goal extends Point {
  kind: 'zone' | 'crate' | 'roam' | 'hunt';
  since: number;
  crate?: PackedCrate;
}

/** бот, которого ведёт этот браузер; моменты времени в миллисекундах часов боя */
export interface Bot extends Point {
  id: number;
  health: number;
  mode: Mode;
  weapon: Weapon;
  height: number;
  yaw: number;
  pitch: number;
  character: Character;
  /** в какую сторону обходит препятствия: 1 или -1 */
  side: number;
  gun: BotGun | null;
  /** аптечек в рюкзаке */
  kits: number;
  /** найденные модули */
  modules: Set<Module>;
  /** что о нём последним узнал сервер */
  told: Motion | null;
  goal: Goal | null;
  path: Point[];
  /** просьба найти дорогу */
  ticket: Ticket | null;
  /** сколько секунд не приближается к точке пути */
  stuck: number;
  /** до какого времени стоит без цели */
  waits: number;
  pace: number;
  /** ключи ящиков, к которым больше не идёт */
  avoided: Set<string>;
  /** ключи ящиков, до которых не нашлось дороги */
  unreachable: Set<string>;
  /** когда попросил открыть ящик */
  asked: number;
  /** в кого целится, 0: ни в кого */
  target: number;
  seen: number;
  /** когда сможет выстрелить в замеченного */
  ready: number;
  clear: boolean;
  /** где видел цель в последний раз */
  last: Point | null;
  decided: boolean;
  /** куда шагает в бою */
  footing: Point | null;
  shifts: number;
  stance: Stance;
  /** за чем прячется в перестрелке */
  cover: Cover | null;
  /** сейчас сидит в укрытии, а не выглядывает */
  hiding: boolean;
  /** когда снова искать укрытие */
  searches: number;
  /** место, откуда услышал выстрел */
  alert: (Point & { until: number }) | null;
  angry: number;
  deaf: number;
  look: number;
  thinks: number;
  /** на сколько радиан смотрит мимо цели */
  off: number;
  moving: number;
  /** сколько секунд ещё не прошагал */
  owed: number;
  /** место приземления */
  spot: Point | null;
  jumps: number;
  /** номер машины, к которой идёт или которую ведёт, или 0 */
  car: number;
  /** когда попросил машину */
  boards: number;
  /** до какого времени не садится за руль */
  walks: number;
  /** до какого времени бросил перестрелку и бежит к машине, чтобы давить */
  raids: number;
  ride: Ride | null;
  /** точка пути и ближе всего к ней */
  leg?: { point: Point; best: number };
  /** скорость падения без купола, пока купол её не погасил */
  drop?: { sink: number; vx: number; vy: number };
  /** угол спирали при посадке */
  orbit?: number;
}

const FASTEST = 1000;

const arm = (weapon: string) => (isGun(weapon) ? createGun(weapon) : null);

/** Бот, каким его прислал сервер. Продолжает с того места и с тем оружием, на котором его оставил прежний хозяин. */
export const createBot = ({ id, health, motion, pack }: SentBot, chance: Chance): Bot => {
  const { mode, weapon, x, y, height, yaw, pitch } = motion;
  const character = characterOf(id);
  return {
    id, health, mode, weapon, x, y, height, yaw, pitch,
    character: { ...character, skill: character.skill * chance.between(0.88, 1.12) },
    side: chance.side(), gun: arm(weapon), kits: pack.kits, modules: new Set(pack.modules), told: null,
    goal: null, path: [], ticket: null, stuck: 0, waits: 0, pace: 0, avoided: new Set(), unreachable: new Set(), asked: 0,
    target: 0, seen: 0, ready: 0, clear: false, last: null, decided: false, footing: null, shifts: 0, stance: 'stand', cover: null, hiding: false, searches: 0,
    alert: null, angry: 0, deaf: 0, look: yaw, thinks: 0, off: Infinity, moving: 0, owed: 0, spot: null, jumps: 0, car: 0, boards: 0, walks: 0, raids: 0, ride: null,
  };
};

const SWAP = 700;

/** Меняет оружие. Сервер помнит время прошлого выстрела, поэтому новое стреляет не раньше, чем смогло бы старое. */
export const equip = (bot: Bot, weapon: Weapon, now: number) => {
  const next = Math.max(bot.gun?.next ?? 0, now + SWAP);
  Object.assign(bot, { weapon, gun: arm(weapon) });
  if (bot.gun) bot.gun.next = next;
};

/** Что рассказать серверу: место и скорость с прошлого раза. */
export const motionOf = (bot: Bot, at: number) => {
  const { mode, stance, weapon, x, y, height, yaw, pitch, told } = bot;
  const seconds = told && (told.mode === mode || (isInAir(told.mode) && isInAir(mode))) ? (at - told.at) / 1000 : 0;
  const speed = (now: number, before: number) => (seconds > 0 && seconds < 1 ? Math.max(-FASTEST, Math.min(FASTEST, (now - before) / seconds)) : 0);
  const motion: Motion = { at, mode, stance: mode === 'walk' ? stance : 'stand', weapon, x, y, height, yaw, pitch, vx: speed(x, told?.x as number), vy: speed(y, told?.y as number), spin: speed(wrapAngle(yaw - (told?.yaw ?? yaw)), 0) };
  bot.told = motion;
  return motion;
};
