import type { Game } from '../../src/engine/page/boot/startup/game-object.ts';
import type { WallSegment } from '../../src/engine/page/player/collision.ts';
import type { Passage } from '../../src/engine/shared/city/decode/buildings.ts';
import type { Circle } from '../../src/net/protocol.ts';

type GroundGame = Pick<Game, 'city' | 'tileOf' | 'segs' | 'isInsideBuilding' | 'inSol' | 'water' | 'ground'>;

export type Ground = ReturnType<typeof createGround>;

/** Клетка сетки в метрах. То же число в server/src/battle/bots/field.rs. */
export const CELL = 1.5;
/** Боты ходят и немного за краем круга. */
export const SPARE = 90;
/** Мосты выше для пешего не считаются. */
const HIGH_DECK = 12;
const NEAR = 2;
const ARCH_ENDS = 1.5;

export const CLOSED = 1;
/** закрывает обзор */
export const TALL = 2;
/** под клеткой вода; если она при этом открыта, над водой мост */
export const WET = 4;
/** Проход под домом: ни дом, ни его стены клетку не закрывают, только забор. */
const ARCH = 8;

const STEPS = [[1, 0], [-1, 0], [0, 1], [0, -1]];

/** Забор, который ниже шага или висит над головой, пройти не мешает. */
const isBarrier = ([, , , , top, bottom]: WallSegment) => !(top < 0.5) && !(bottom > 2);

/** Где бот может пройти и что закрывает обзор: сетка вокруг места боя. */
export const createGround = (game: GroundGame, { x, y, radius }: Circle) => {
  const half = Math.ceil((radius + SPARE) / CELL);
  const width = half * 2;
  const left = Math.floor(x / CELL) - half;
  const low = Math.floor(y / CELL) - half;
  const cells = new Uint8Array(width * width);

  const centerOf = (cell: number) => [(left + (cell % width) + 0.5) * CELL, (low + Math.floor(cell / width) + 0.5) * CELL];
  const columnOf = (px: number) => Math.floor(px / CELL) - left;
  const rowOf = (py: number) => Math.floor(py / CELL) - low;
  const isInside = (px: number, py: number) => Math.hypot(px - x, py - y) < radius + SPARE;

  const stateAt = (px: number, py: number) => {
    const wet = game.water(px, py) ? WET : 0;
    if (game.isInsideBuilding(px, py) || game.inSol(px, py)) return CLOSED | TALL | wet;
    return wet && game.ground(px, py, HIGH_DECK) === null ? CLOSED | wet : wet;
  };

  /** Клетки вдоль середины арки. Соседние всегда граничат стороной, иначе по ним не пройти. */
  const openArch = ({ path }: Passage) => {
    let last: number[] | null = null;
    const add = (px: number, py: number) => {
      const [column, row] = [columnOf(px), rowOf(py)];
      const joint = last && last[0] !== column && last[1] !== row ? [[column, last[1]]] : [];
      for (const [c, r] of [...joint, [column, row]]) if (c >= 0 && r >= 0 && c < width && r < width) cells[r * width + c] = ARCH;
      last = [column, row];
    };
    for (let i = 0; i + 3 < path.length; i += 2) {
      const [ax, ay, bx, by] = path.slice(i, i + 4);
      const length = Math.hypot(bx - ax, by - ay) || 1;
      for (let away = -ARCH_ENDS; away <= length + ARCH_ENDS; away += CELL / 4) add(ax + ((bx - ax) / length) * away, ay + ((by - ay) / length) * away);
    }
  };

  const closeWall = ({ 0: ax, 1: ay, 2: bx, 3: by, isFence }: WallSegment) => {
    const count = Math.max(1, Math.ceil(Math.hypot(bx - ax, by - ay) / (CELL / 3)));
    for (let i = 0; i <= count; i++) {
      const [column, row] = [columnOf(ax + ((bx - ax) * i) / count), rowOf(ay + ((by - ay) * i) / count)];
      if (column < 0 || row < 0 || column >= width || row >= width) continue;
      const cell = row * width + column;
      if (isFence || !(cells[cell] & ARCH)) cells[cell] |= CLOSED;
    }
  };

  const tiles = new Set<number>();
  for (let row = 0; row < width; row += 16) for (let column = 0; column < width; column += 16) tiles.add(game.tileOf((left + column) * CELL, (low + row) * CELL));

  for (let cell = 0; cell < cells.length; cell++) {
    const [px, py] = centerOf(cell);
    cells[cell] = isInside(px, py) ? stateAt(px, py) : CLOSED;
  }
  for (const passage of game.city?.passages ?? []) if (isInside(passage.path[0], passage.path[1])) openArch(passage);
  for (const tile of tiles) if (tile >= 0) for (const wall of game.segs(tile)) if (isBarrier(wall)) closeWall(wall);
  for (let cell = 0; cell < cells.length; cell++) {
    const [column, row] = [cell % width, Math.floor(cell / width)];
    if (column < 1 || row < 1 || column >= width - 1 || row >= width - 1) cells[cell] |= CLOSED;
    cells[cell] &= ~ARCH;
  }

  /** Самый большой связный кусок: из отрезанного двора бот никуда не уйдёт. */
  const findMain = () => {
    const labels = new Uint32Array(cells.length);
    let [next, main, largest] = [1, 0, 0];
    for (let start = 0; start < cells.length; start++) {
      if (labels[start] || cells[start] & CLOSED) continue;
      const queue = [start];
      labels[start] = next;
      for (let head = 0; head < queue.length; head++)
        for (const [dx, dy] of STEPS) {
          const near = queue[head] + dx + dy * width;
          if (labels[near] || cells[near] & CLOSED) continue;
          labels[near] = next;
          queue.push(near);
        }
      if (queue.length > largest) [largest, main] = [queue.length, next];
      next++;
    }
    return (px: number, py: number) => {
      const [column, row] = [columnOf(px), rowOf(py)];
      return column >= 0 && row >= 0 && column < width && row < width && labels[row * width + column] === main;
    };
  };
  const isConnected = findMain();

  return {
    width, left, low, cells,
    middle: { x, y, radius },
    isInside,
    isConnected,
    /** Есть ли дорога хотя бы к месту рядом: ящик может стоять вплотную к стене. */
    isReachable(px: number, py: number) {
      if (isConnected(px, py)) return true;
      for (let away = 1; away <= NEAR; away++)
        for (let i = 0; i < away * 8; i++) {
          const angle = (i * Math.PI) / (away * 4);
          if (isConnected(px + Math.sin(angle) * away * CELL, py + Math.cos(angle) * away * CELL)) return true;
        }
      return false;
    },
  };
};
