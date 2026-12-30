import type { RideSpot } from '../../engine/page/player/ride-mode.ts';
import type { Mark } from '../../net/map.ts';
import type { Point } from '../../shared/point.ts';

/** за кем можно смотреть */
type Watched = Mark & { height?: number };

/** кого видели последним, без имени: место, откуда начали */
type Seen = Point & Partial<Pick<Watched, 'yaw' | 'height' | 'mode'>>;

interface WatchParts {
  peers: { marks: () => Watched[] };
  isOut: (id: number) => boolean;
  ground?: (x: number, y: number) => number | null;
}

const LINGER = 1500;
const VIEWS: Record<string, Pick<RideSpot, 'distance' | 'up'>> = {
  walk: { distance: 4.5, up: 2.3 },
  car: { distance: 9, up: 3.6 },
  glide: { distance: 13, up: 5 },
  plane: { distance: 26, up: 7 },
};

const distanceBetween = (one: Point, other: Point) => Math.hypot(one.x - other.x, one.y - other.y);

/** Наблюдение за живыми: сначала за тем, кого назвали, потом за его победителем или ближайшим. */
export const createWatch = ({ peers, isOut, ground = () => 0 }: WatchParts) => {
  const killers = new Map<number, number>();
  let target = 0;
  let seen: Seen | null = null;
  let lostAt = 0;

  const alive = () => peers.marks().filter(({ id }) => !isOut(id)).sort((one, other) => one.id - other.id);
  const nearest = (list: Watched[]): Watched | undefined => (seen ? [...list].sort((one, other) => distanceBetween(one, seen!) - distanceBetween(other, seen!)) : list)[0];

  const follow = (mark: Watched) => {
    const { yaw, height } = mark.id === target ? seen! : {} as Seen;
    [target, lostAt] = [mark.id, 0];
    seen = { yaw, height, ...mark };
  };

  return {
    get target() {
      return target;
    },
    get count() {
      return alive().length;
    },
    /** Запоминает, кто кого выбил. */
    note: ({ id, by }: { id: number; by: number }) => killers.set(id, by),
    begin(id: number, from: Point) {
      [target, seen] = [0, { x: from.x, y: from.y }];
      const list = alive();
      const first = list.find((mark) => mark.id === id) ?? nearest(list);
      if (first) follow(first);
    },
    forget() {
      killers.clear();
      [target, seen] = [0, null];
    },
    turn(side: number) {
      const list = alive();
      if (!list.length) return;
      const index = list.findIndex(({ id }) => id === target);
      follow(list.at((index + side) % list.length)!);
    },
    step(now: number) {
      const list = alive();
      const mark = list.find(({ id }) => id === target);
      if (mark) return follow(mark);
      lostAt ||= now;
      if (target && now - lostAt < LINGER) return;
      const heir = list.find(({ id }) => id === killers.get(target)) ?? nearest(list);
      if (heir) follow(heir);
    },
    /** Место для камеры: за спиной того, за кем смотрим, а пока никого нет, там, откуда начали. */
    place(): RideSpot | null {
      if (!seen) return null;
      const { x, y, yaw = 0, mode } = seen;
      return { x, y, height: seen.height ?? ground(x, y) ?? 0, yaw, canJump: false, ...(VIEWS[mode!] ?? VIEWS.walk) };
    },
  };
};
