import { wrapAngle } from '../../shared/angles.ts';
import type { Circle, Phase, Reason, Round, Zone } from '../../net/protocol.ts';
import type { Point } from '../../shared/point.ts';
import type { Result } from '../round.ts';

export type ScreenName = 'seek' | 'lost' | 'offline' | 'full' | 'outdated' | 'gathering' | 'plane' | 'air' | 'fight' | 'fall' | 'victory' | 'defeat' | 'over' | 'watch';

/** по чему выбирают экран */
export interface ScreenFacts {
  /** есть ли связь */
  ready: boolean;
  phase: Phase | null;
  result: Result | null;
  /** прыгнул ли из самолёта */
  jumped: boolean;
  mode: string;
  /** ещё падает после смерти */
  falling: boolean;
  /** сколько миллисекунд нет связи */
  waited: number;
  /** ждёт первого ответа или нового боя */
  seeking: boolean;
  refused: Reason | null;
  watching: boolean;
}

export interface TableCell {
  value: string | number;
  label: string;
  main?: boolean;
  hot?: boolean;
}

export interface Table {
  title: string;
  cells: TableCell[];
}

export type WayBack = ReturnType<typeof wayBack>;

/** Сколько миллисекунд падает убитый, прежде чем появится экран с местом. */
export const FALL = 3000;
const PATIENCE = 8000;
const GOLDEN_ANGLE = 2.39996;
const CLOSEST = 0.35;

/** Экраны во всю страницу: на них курсор свободен. */
const CARDS = new Set<string>(['victory', 'defeat', 'over', 'offline', 'full', 'outdated']);
export const isCard = (screen: string) => CARDS.has(screen);

const chooseWithoutServer = ({ refused, waited, seeking }: ScreenFacts): ScreenName => {
  if (refused === 'version') return 'outdated';
  if (refused === 'full') return 'full';
  if (waited > PATIENCE) return 'offline';
  return seeking ? 'seek' : 'lost';
};

const chooseForOut = ({ phase, result, falling, watching }: ScreenFacts): ScreenName => {
  if (result!.place === 1) return 'victory';
  if (falling) return 'fall';
  if (phase === 'over') return 'over';
  return watching ? 'watch' : 'defeat';
};

/**
 * Какой экран видит игрок.
 * ready: есть ли связь, waited: сколько её нет, seeking: ждём первого ответа или нового боя,
 * falling: ещё падает после смерти, jumped: прыгнул ли из самолёта, mode: как игрок движется.
 */
export const chooseScreen = (facts: ScreenFacts): ScreenName => {
  const { ready, phase, result, jumped, mode } = facts;
  if (!ready) return chooseWithoutServer(facts);
  if (!phase) return 'seek';
  if (phase === 'gathering') return 'gathering';
  if (result) return chooseForOut(facts);
  if (phase === 'flight' && !jumped) return 'plane';
  return mode === 'glide' ? 'air' : 'fight';
};

export const formatClock = (ms: number) => {
  const seconds = Math.max(0, Math.ceil(ms / 1000));
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
};

export const plural = (count: number, one: string, few: string, many: string) => {
  const [tens, units] = [count % 100, count % 10];
  if (tens > 10 && tens < 20) return many;
  return units === 1 ? one : units > 1 && units < 5 ? few : many;
};

const describeZone = ({ since, until }: Zone, now: number) => {
  if (now < since) return { value: formatClock(since - now), label: 'до сжатия' };
  if (now < until) return { value: formatClock(until - now), label: 'круг сжимается', hot: true };
  return { value: 'Финал', label: 'круг больше не сжимается', hot: true };
};

/** Таблица сверху: где идёт бой и числа под ним, главное посередине. */
export const describeTable = (screen: string, { data, now, kills }: { data: Round | null; now: number; kills: number }): Table | null => {
  if (!data) return null;
  const people = { value: data.fighters, label: plural(data.fighters, 'человек', 'человека', 'человек') };
  const alive = { value: data.left, label: plural(data.left, 'живой', 'живых', 'живых') };
  if (screen === 'gathering') return { title: data.place, cells: [people, { value: formatClock(data.until - now), label: 'до вылета', main: true }] };
  if (data.phase === 'flight') return { title: '', cells: [alive, { value: formatClock(data.flight.until - now), label: 'до конца полёта', main: true }] };
  if (data.phase !== 'fight' || isCard(screen)) return null;
  return { title: '', cells: [alive, { ...describeZone(data.zone, now), main: true }, { value: kills, label: plural(kills, 'убийство', 'убийства', 'убийств') }] };
};

/** Объявление о круге. Новый ключ означает, что его пора показать. */
export const describeNews = ({ phase, zone }: { phase: Phase; zone: Pick<Zone, 'stage' | 'since' | 'until'> }, now: number) => {
  if (phase !== 'fight') return null;
  if (now >= zone.since) return now < zone.until ? { key: `${zone.stage} сжимается`, text: 'Круг сжимается' } : null;
  return { key: `${zone.stage} ждёт`, text: 'Следующий круг уже на карте' };
};

/** Куда и сколько идти до края круга: метры и поворот стрелки от взгляда игрока. */
export const wayBack = ({ x, y, yaw }: Point & { yaw: number }, circle: Circle) => {
  const [dx, dy] = [circle.x - x, circle.y - y];
  return { meters: Math.max(1, Math.ceil(Math.hypot(dx, dy) - circle.radius)), turn: wrapAngle(Math.atan2(dx, dy) - yaw) };
};

const NEARER = [1, 0.8, 0.6, 0.4, 0.2];
const SHOULDER = 1;

/** Своё место на сборе: номера расходятся по кругу, но дом не отделяет от середины никого. */
export const campPlace = ({ x, y, radius }: Circle, id: number, isBlocked: (place: Point) => boolean) => {
  const angle = id * GOLDEN_ANGLE;
  const [east, north] = [Math.sin(angle), Math.cos(angle)];
  const distance = radius * (CLOSEST + (1 - CLOSEST) * ((id * 0.618) % 1));
  const at = (away: number) => ({ x: x + east * away, y: y + north * away });
  const isOpen = (away: number) => {
    for (let step = 0; step <= away + SHOULDER; step++) if (isBlocked(at(step))) return false;
    return true;
  };
  return at(distance * (NEARER.find((share) => isOpen(distance * share)) ?? 0));
};

export const lookAt = (from: Point, to: Point) => (Math.atan2(to.x - from.x, to.y - from.y) * 180) / Math.PI;
