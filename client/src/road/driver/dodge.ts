import { clamp } from '../../shared/math.ts';
import type { PathPoint } from '../roads/route.ts';

const { abs, hypot, max } = Math;

/** что объехать: место и половина ширины */
export interface Obstacle {
  x: number;
  y: number;
  size: number;
}

interface PathMark {
  side: number;
  along: number;
  size: number;
}

/** Где препятствие относительно пути: side вбок от него, along метров вперёд. */
const markOnPath = (points: Pick<PathPoint, 'place'>[], { x, y, size }: Obstacle, reach: number) => {
  let [passed, best] = [0, null] as [number, PathMark | null];
  for (let i = 1; i < points.length && passed < reach; i++) {
    const [from, to] = [points[i - 1].place, points[i].place];
    const length = hypot(to[0] - from[0], to[1] - from[1]) || 1e-6;
    const way = [(to[0] - from[0]) / length, (to[1] - from[1]) / length];
    const along = (x - from[0]) * way[0] + (y - from[1]) * way[1];
    const side = (x - from[0]) * way[1] - (y - from[1]) * way[0];
    if (along > -2 && along < length + 2 && abs(side) < 12 && (!best || abs(side) < abs(best.side))) best = { side, along: passed + along, size };
    passed += length;
  }
  return best;
};

/** Выбирает смещение от оси пути, при котором меньше всего мешают препятствия. */
export const dodge = (points: Pick<PathPoint, 'place'>[], obstacles: Obstacle[], reach: number, room: number, wish: number, current: number) => {
  const marks = obstacles.map((obstacle) => markOnPath(points, obstacle, reach)).filter((mark) => mark && mark.along > 1 && mark.along < reach) as PathMark[];
  let choice = { offset: clamp(wish, -room, room), cost: Infinity };
  for (let offset = -room; offset <= room + 0.01; offset += max(0.5, room / 5)) {
    let cost = abs(offset - wish) * 0.12 + abs(offset - current) * 0.1;
    for (const { side, along, size } of marks) cost += clamp((size + 1.3 - abs(side - offset)) / 0.8, 0, 1) * (2.5 - (along / reach) * 1.5);
    if (cost < choice.cost) choice = { offset, cost };
  }
  return choice.offset;
};
