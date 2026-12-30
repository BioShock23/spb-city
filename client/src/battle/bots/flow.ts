import { CELL } from './ground.ts';
import type { Circle } from '../../net/protocol.ts';
import type { Ground, Point } from './ground.ts';

export type Flow = ReturnType<typeof createFlow>;

const STRAIGHT = 5;
const DIAGONAL = 7;
const RINGS = DIAGONAL + 1;
const NEVER = 0x7fffffff;

/**
 * Дороги от любого места к середине нового круга, одни на всех ботов: волна расходится от цели по кусочку за кадр.
 * distance(x, y) отвечает, сколько метров идти, или null, пока волна туда не дошла.
 */
export const createFlow = (ground: Ground) => {
  const { width } = ground;
  const offsets = Int32Array.of(1, -1, width, -width, width + 1, width - 1, 1 - width, -1 - width);
  const across = Int32Array.of(1, -1, 0, 0, 1, -1, 1, -1);
  const far = new Int32Array(ground.size);
  let rings: number[][] = [];
  let cost = 0;
  let target: Circle | null = null;

  const isEdge = (cell: number) => {
    const column = cell % width;
    return column < 1 || column >= width - 1 || cell < width || cell >= ground.size - width;
  };

  const spread = (cell: number) => {
    for (let i = 0; i < 8; i++) {
      const next = cell + offsets[i];
      const length = cost + (i > 3 ? DIAGONAL : STRAIGHT);
      if (far[next] <= length || isEdge(next) || !ground.isOpenCell(next)) continue;
      if (i > 3 && (!ground.isOpenCell(cell + across[i]) || !ground.isOpenCell(next - across[i]))) continue;
      far[next] = length;
      rings[length % RINGS].push(next);
    }
  };

  const reached = (x: number, y: number) => {
    const cell = ground.openCellNear(x, y);
    return cell >= 0 && far[cell] < cost ? cell : -1;
  };

  return {
    aim(circle: Circle) {
      if (target && Math.hypot(target.x - circle.x, target.y - circle.y) < 1 && target.radius === circle.radius) return;
      target = { x: circle.x, y: circle.y, radius: circle.radius };
      far.fill(NEVER);
      rings = Array.from({ length: RINGS }, () => []);
      cost = 0;
      const start = ground.mainCellNear(circle.x, circle.y);
      if (start < 0) return;
      far[start] = 0;
      rings[0].push(start);
    },
    step(cells: number) {
      for (let left = cells, empty = 0; left > 0 && empty < RINGS; ) {
        const ring = rings[cost % RINGS];
        if (!ring?.length) {
          empty++;
          cost++;
          continue;
        }
        empty = 0;
        const cell = ring.pop()!;
        if (far[cell] !== cost) continue;
        spread(cell);
        left--;
      }
    },
    distance(x: number, y: number) {
      const cell = reached(x, y);
      return cell < 0 ? null : (far[cell] / STRAIGHT) * CELL;
    },
    /** Дорога к середине круга, stop(point) обрывает её раньше. null, пока волна не дошла. */
    path(from: Point, stop: (point: Point) => boolean) {
      let cell = reached(from.x, from.y);
      if (cell < 0) return null;
      const points = [ground.placeOf(cell)];
      while (far[cell] > 0) {
        let best = cell;
        for (let i = 0; i < 8; i++) {
          const next = cell + offsets[i];
          if (far[next] >= far[best]) continue;
          if (i > 3 && (!ground.isOpenCell(cell + across[i]) || !ground.isOpenCell(next - across[i]))) continue;
          best = next;
        }
        if (best === cell) break;
        cell = best;
        const point = ground.placeOf(cell);
        points.push(point);
        if (stop(point)) break;
      }
      return ground.straighten(points);
    },
  };
};
