import type { Ground, Point } from './ground.ts';

export type Paths = ReturnType<typeof createPaths>;

/** просьба найти дорогу; dropped: больше не нужна */
export interface Ticket {
  from: Point;
  to: Point;
  ready: boolean;
  path: Point[] | null;
  dropped: boolean;
}

/** поиск, который идёт сейчас: клетки начала и цели */
interface Search {
  ticket: Ticket;
  start: number;
  goal: number;
  visited: number;
}

const DIAGONAL = Math.SQRT2;
const HURRY = 1.35;
const LIMIT = 25_000;

/** Двоичная куча на обычных массивах чисел: за бой через неё проходят миллионы клеток. */
const createQueue = () => {
  const costs: number[] = [];
  const cells: number[] = [];
  return {
    get size() {
      return cells.length;
    },
    clear() {
      costs.length = 0;
      cells.length = 0;
    },
    push(cost: number, cell: number) {
      let at = cells.length;
      for (; at > 0; ) {
        const up = (at - 1) >> 1;
        if (costs[up] <= cost) break;
        costs[at] = costs[up];
        cells[at] = cells[up];
        at = up;
      }
      costs[at] = cost;
      cells[at] = cell;
    },
    pop() {
      const top = cells[0];
      const cost = costs.pop()!;
      const cell = cells.pop()!;
      const size = cells.length;
      if (!size) return top;
      let at = 0;
      for (;;) {
        let child = at * 2 + 1;
        if (child >= size) break;
        if (child + 1 < size && costs[child + 1] < costs[child]) child++;
        if (costs[child] >= cost) break;
        costs[at] = costs[child];
        cells[at] = cells[child];
        at = child;
      }
      costs[at] = cost;
      cells[at] = cell;
      return top;
    },
  };
};

/**
 * Поиск дороги по сетке. Просьбы стоят в очереди, за кадр просматривается не больше nodes клеток.
 * ask(from, to) возвращает билет: ready, затем path со списком точек или null, если дойти нельзя.
 */
export const createPaths = (ground: Ground) => {
  const { width } = ground;
  const offsets = Int32Array.of(1, -1, width, -width, width + 1, width - 1, 1 - width, -1 - width);
  /** Шаг вбок у каждого из восьми направлений: по диагонали нельзя срезать угол дома. */
  const across = Int32Array.of(1, -1, 0, 0, 1, -1, 1, -1);
  const far = new Float32Array(ground.size);
  const back = new Int32Array(ground.size);
  const seen = new Uint32Array(ground.size);
  const queue = createQueue();
  const waiting: Ticket[] = [];
  let round = 0;
  let current: Search | null = null;

  const guess = (cell: number, goal: number) => {
    const dx = Math.abs((cell % width) - (goal % width));
    const dy = Math.abs(Math.floor(cell / width) - Math.floor(goal / width));
    return (Math.max(dx, dy) + (DIAGONAL - 1) * Math.min(dx, dy)) * HURRY;
  };

  const finish = (path: Point[] | null) => {
    Object.assign(current!.ticket, { ready: true, path });
    current = null;
  };

  const collect = (goal: number, start: number) => {
    const points = [ground.placeOf(goal)];
    for (let cell = goal; cell !== start; ) {
      cell = back[cell];
      points.push(ground.placeOf(cell));
    }
    return ground.straighten(points.reverse());
  };

  const begin = () => {
    const ticket = waiting.shift()!;
    if (ticket.dropped) return;
    const [start, goal] = [ticket.from, ticket.to].map(({ x, y }) => ground.openCellNear(x, y));
    current = { ticket, start, goal, visited: 0 };
    if (start < 0 || goal < 0 || !ground.areJoined(start, goal)) return finish(null);
    if (start === goal) return finish([ground.placeOf(goal)]);
    round++;
    queue.clear();
    queue.push(guess(start, goal), start);
    [far[start], seen[start], back[start]] = [0, round, start];
  };

  const visit = (cell: number) => {
    const { goal } = current!;
    const so = far[cell];
    for (let i = 0; i < 8; i++) {
      const next = cell + offsets[i];
      const length = so + (i > 3 ? DIAGONAL : 1);
      if ((seen[next] === round && far[next] <= length) || !ground.isOpenCell(next)) continue;
      const column = next % width;
      if (column < 1 || column >= width - 1 || next < width || next >= ground.size - width) continue;
      if (i > 3 && (!ground.isOpenCell(cell + across[i]) || !ground.isOpenCell(next - across[i]))) continue;
      far[next] = length;
      back[next] = cell;
      seen[next] = round;
      queue.push(length + guess(next, goal), next);
    }
  };

  return {
    ask(from: Point, to: Point) {
      const ticket: Ticket = { from: { x: from.x, y: from.y }, to: { x: to.x, y: to.y }, ready: false, path: null, dropped: false };
      waiting.push(ticket);
      return ticket;
    },
    get waiting() {
      return waiting.length + Number(current !== null);
    },
    step(nodes: number) {
      for (let left = nodes; left > 0; left--) {
        if (!current) {
          if (!waiting.length) return;
          begin();
          continue;
        }
        if (current.ticket.dropped) {
          current = null;
          continue;
        }
        if (!queue.size || current.visited++ > LIMIT) {
          finish(null);
          continue;
        }
        const cell = queue.pop();
        if (cell === current.goal) finish(collect(cell, current.start));
        else visit(cell);
      }
    },
  };
};
