import type { Circle, Zone } from '../../net/protocol.ts';
import type { Bot } from './bot.ts';
import type { Chance } from './chance.ts';
import type { PackedCrate } from '../../weapon/crates/grid.ts';
import type { Ground, Point } from './ground.ts';

/** чего бот хочет от шага в бою */
export interface Wants {
  cover?: boolean;
  flee?: boolean;
  distance?: number;
}

interface SpotSearch {
  ground: Ground;
  chance: Chance;
  others: Bot[];
  /** на каком расстоянии от бота искать */
  near?: number;
}

interface CrateSearch {
  zone: Zone | null;
  /** ключи ящиков, к которым идут свои */
  claimed: Set<string>;
  /** откуда слышна стрельба */
  danger?: Point[];
  farthest?: number;
}

interface FootingSearch {
  ground: Ground;
  chance: Chance;
  circle: Circle | null;
  others: Bot[];
  wants: Wants;
}

/** кто решает, пора ли идти */
type Leaver = Point & { character: Pick<Bot['character'], 'early'> };

const RUN_ESTIMATE = 4.2;
const DETOUR = 1.45;
const INSIDE = 0.85;
const CANDIDATES = 9;
const LEG = 110;
const CROWD = 28;

const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);

/** Пора ли к новому кругу. walk: сколько метров идти до его середины на самом деле, null, если неизвестно. Нетерпеливые уходят рано, наглые в последний момент. */
export const mustMove = (bot: Leaver, zone: Pick<Zone, 'to' | 'until'> | null, circle: Circle | null, now: number, walk: number | null = null) => {
  if (!zone) return false;
  if (circle && distance(bot, circle) > circle.radius - 2) return true;
  const straight = distance(bot, zone.to) - zone.to.radius * INSIDE;
  if (straight <= 0) return false;
  const left = walk === null ? straight * DETOUR : Math.max(straight, walk - zone.to.radius * INSIDE);
  return now > zone.until - (left / RUN_ESTIMATE + bot.character.early) * 1000;
};

/** Насколько глубоко в новый круг зайдёт бот, метров от края. */
export const depthIn = ({ radius }: Circle, chance: Chance) => radius * chance.between(0.15, 0.8);

/** Точка внутри круга, куда можно дойти. Чужой толпы избегает, слишком далеко не ходит. */
export const chooseSpot = (bot: Bot, circle: Circle, { ground, chance, others, near = LEG }: SpotSearch) => {
  let [best, least]: [Point | null, number] = [null, Infinity];
  for (let i = 0; i < CANDIDATES; i++) {
    const spot = chance.inside(circle, INSIDE);
    if (!ground.isConnected(spot.x, spot.y)) continue;
    const crowd = others.reduce((sum: number, other) => sum + (other !== bot && distance(other, spot) < CROWD ? 1 : 0), 0);
    const cost = Math.abs(distance(bot, spot) - near) + crowd * 60 + chance.between(0, 40);
    if (cost < least) [best, least] = [spot, cost];
  }
  return best;
};

/** Ближайший ящик, который никто из своих не выбрал и который не останется за кругом. */
export const chooseCrate = (bot: Bot, crates: PackedCrate[], { zone, claimed, danger = [], farthest = 260 }: CrateSearch) => {
  let [best, least]: [PackedCrate | null, number] = [null, farthest];
  for (const crate of crates) {
    const key = `${crate.column}:${crate.row}`;
    if (claimed.has(key) || bot.avoided.has(key)) continue;
    const away = distance(bot, crate);
    const outside = zone ? Math.max(0, distance(crate, zone.to) - zone.to.radius) : 0;
    const scary = danger.some((spot) => distance(spot, crate) < 35) ? 70 : 0;
    const cost = away + outside * 0.7 + scary;
    if (cost < least) [best, least] = [crate, cost];
  }
  return best;
};

/** Куда шагнуть в бою: рядом, по прямой, не в стену. wants: cover спрятаться, distance держать столько метров, flee уйти подальше. */
export const chooseFooting = (bot: Bot, enemy: Point, { ground, chance, circle, others, wants }: FootingSearch) => {
  let [best, most]: [Point | null, number] = [null, -Infinity];
  const reach: [from: number, to: number] = wants.cover || wants.flee ? [4, 17] : [2.5, 7];
  for (let i = 0; i < 11; i++) {
    const [angle, away] = [chance.between(0, Math.PI * 2), chance.between(...reach)];
    const spot = { x: bot.x + Math.sin(angle) * away, y: bot.y + Math.cos(angle) * away };
    if (!ground.isClear(bot, spot)) continue;
    if (circle && distance(spot, circle) > circle.radius - 2) continue;
    const gap = distance(spot, enemy);
    const hidden = !ground.sees(spot, enemy);
    let worth = chance.between(0, 4) - others.reduce((sum: number, other) => sum + (other !== bot && distance(other, spot) < 3 ? 6 : 0), 0);
    if (wants.cover) worth += hidden ? 30 - away : 0;
    if (wants.flee) worth += gap + (hidden ? 25 : 0);
    if (wants.distance) worth += (hidden ? -20 : 0) - Math.abs(gap - wants.distance) * 0.7;
    if (worth > most) [best, most] = [spot, worth];
  }
  return best;
};
