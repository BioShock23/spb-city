import type { Game } from '../../engine/page/boot/startup/game-object.ts';
import type { WallSegment } from '../../engine/page/player/collision.ts';
import type { Passage } from '../../engine/shared/city/decode/buildings.ts';
import type { Circle } from '../../net/protocol.ts';

export interface Point {
  x: number;
  y: number;
}

export type Ground = ReturnType<typeof createGround>;

type GroundGame = Pick<Game, 'city' | 'tileOf' | 'segs' | 'isInsideBuilding' | 'inSol' | 'water' | 'ground'>;

/** подходит ли клетка */
type Suits = (cell: number) => boolean;

export const CELL = 1.5;
const BLOCK = 16;
const SPARE = 90;
const STREET = 3;
const HIGH_DECK = 12;
const STRIDE = 0.7;
const LABELS = 65535;
const LABEL_STEP = 12_000;
const BLOCKS_STEP = 6;
const NEAR = 6;
const FAR = 60;
const FARTHEST = 48;

const CLOSED = 1;
const TALL = 2;
/** Проход под домом: ни дом, ни его стены клетку не закрывают, только забор. */
const ARCH = 4;
const ARCH_ENDS = 1.5;

const STEPS = [[1, 0], [-1, 0], [0, 1], [0, -1]];

/** Забор, который ниже шага или висит над головой, пройти не мешает. */
const isBarrier = ([, , , , top, bottom]: WallSegment) => !(top < 0.5) && !(bottom > 2);

/**
 * Где бот может пройти и что закрывает обзор: сетка вокруг места боя.
 * Строится из данных всего города, поэтому работает и там, куда игрок не дошёл. Кусок считается, когда понадобился, остальные понемногу заранее.
 */
export const createGround = (game: GroundGame, { x, y, radius }: Circle) => {
  const blocks = Math.ceil(((radius + SPARE) * 2) / CELL / BLOCK);
  const width = blocks * BLOCK;
  const left = Math.floor(x / CELL) - width / 2;
  const low = Math.floor(y / CELL) - width / 2;
  const cells = new Uint8Array(width * width);
  const built = new Uint8Array(blocks * blocks);
  const walls = new Map<number, WallSegment[]>();
  const labels = new Uint16Array(width * width);
  let ahead = 0;
  let main = 0;

  const placeOf = (cell: number) => ({ x: (left + (cell % width) + 0.5) * CELL, y: (low + Math.floor(cell / width) + 0.5) * CELL });

  const archCells = new Map<number, number[]>();

  /** Клетки вдоль середины арки. Соседние всегда граничат стороной, иначе по ним не пройти. */
  const openArch = ({ path }: Passage) => {
    let last: number[] | null = null;
    const add = (px: number, py: number) => {
      const [column, row] = [Math.floor(px / CELL) - left, Math.floor(py / CELL) - low];
      const joint = last && last[0] !== column && last[1] !== row ? [[column, last[1]]] : [];
      for (const [c, r] of [...joint, [column, row]]) {
        if (c < 0 || r < 0 || c >= width || r >= width) continue;
        const block = (r >> 4) * blocks + (c >> 4);
        archCells.set(block, [...(archCells.get(block) ?? []), r * width + c]);
      }
      last = [column, row];
    };
    for (let i = 0; i + 3 < path.length; i += 2) {
      const [ax, ay, bx, by] = path.slice(i, i + 4);
      const length = Math.hypot(bx - ax, by - ay) || 1;
      const [ux, uy] = [(bx - ax) / length, (by - ay) / length];
      for (let away = -ARCH_ENDS; away <= length + ARCH_ENDS; away += CELL / 4) add(ax + ux * away, ay + uy * away);
    }
  };

  for (const passage of game.city?.passages ?? []) if (Math.hypot(passage.path[0] - x, passage.path[1] - y) < radius + SPARE) openArch(passage);

  const closeWall = ({ 0: ax, 1: ay, 2: bx, 3: by, isFence }: WallSegment, from: number, to: number, bottom: number, top: number) => {
    const count = Math.max(1, Math.ceil(Math.hypot(bx - ax, by - ay) / (CELL / 3)));
    for (let i = 0; i <= count; i++) {
      const column = Math.floor((ax + ((bx - ax) * i) / count) / CELL) - left;
      const row = Math.floor((ay + ((by - ay) * i) / count) / CELL) - low;
      if (column < from || column >= to || row < bottom || row >= top) continue;
      const cell = row * width + column;
      if (isFence || !(cells[cell] & ARCH)) cells[cell] |= CLOSED;
    }
  };

  const wallsIn = (from: number, bottom: number) => {
    const corners = [[0, 0], [BLOCK, 0], [0, BLOCK], [BLOCK, BLOCK]];
    const tiles = new Set(corners.map(([dx, dy]) => game.tileOf((left + from + dx) * CELL, (low + bottom + dy) * CELL)));
    for (const tile of tiles) if (tile >= 0 && !walls.has(tile)) walls.set(tile, game.segs(tile));
    return [...tiles].flatMap((tile) => {
      const [minX, minY] = [(left + from) * CELL, (low + bottom) * CELL];
      const [maxX, maxY] = [minX + BLOCK * CELL, minY + BLOCK * CELL];
      return (walls.get(tile) ?? []).filter((wall) =>
        Math.max(wall[0], wall[2]) >= minX && Math.min(wall[0], wall[2]) <= maxX && Math.max(wall[1], wall[3]) >= minY && Math.min(wall[1], wall[3]) <= maxY && isBarrier(wall));
    });
  };

  const stateAt = (px: number, py: number) => {
    if (game.isInsideBuilding(px, py) || game.inSol(px, py)) return CLOSED | TALL;
    return game.water(px, py) && game.ground(px, py, HIGH_DECK) === null ? CLOSED : 0;
  };

  /** За краем поля боя всё закрыто: туда ходить незачем. */
  const isOutside = (from: number, bottom: number) => Math.hypot((left + from + BLOCK / 2) * CELL - x, (low + bottom + BLOCK / 2) * CELL - y) > radius + SPARE;

  const buildBlock = (block: number) => {
    built[block] = 1;
    const [from, bottom] = [(block % blocks) * BLOCK, Math.floor(block / blocks) * BLOCK];
    if (isOutside(from, bottom)) {
      for (let row = bottom; row < bottom + BLOCK; row++) cells.fill(CLOSED, row * width + from, row * width + from + BLOCK);
      return;
    }
    for (let row = bottom; row < bottom + BLOCK; row++)
      for (let column = from; column < from + BLOCK; column++) cells[row * width + column] = stateAt((left + column + 0.5) * CELL, (low + row + 0.5) * CELL);
    for (const cell of archCells.get(block) ?? []) cells[cell] = ARCH;
    for (const wall of wallsIn(from, bottom)) closeWall(wall, from, from + BLOCK, bottom, bottom + BLOCK);
  };

  const cellAt = (px: number, py: number) => {
    const [column, row] = [Math.floor(px / CELL) - left, Math.floor(py / CELL) - low];
    return column < 1 || row < 1 || column >= width - 1 || row >= width - 1 ? -1 : row * width + column;
  };

  const read = (cell: number) => {
    const column = cell % width;
    const block = ((((cell - column) / width) >> 4) * blocks) + (column >> 4);
    if (!built[block]) buildBlock(block);
    return cells[cell];
  };

  /** Помечает связные куски: из отрезанного двора бот никуда не уйдёт, поэтому садиться туда нельзя. */
  function* label() {
    let [next, largest] = [1, 0];
    const queue = new Int32Array(width * width);
    let spent = 0;
    for (let start = 0; start < cells.length && next < LABELS; start++) {
      if ((start & 32767) === 0) yield;
      if (labels[start] || cellAtEdge(start) || read(start) & CLOSED) continue;
      let [head, tail] = [0, 0];
      queue[tail++] = start;
      labels[start] = next;
      while (head < tail) {
        const cell = queue[head++];
        for (const [dx, dy] of STEPS) {
          const near = cell + dx + dy * width;
          if (labels[near] || cellAtEdge(near) || read(near) & CLOSED) continue;
          labels[near] = next;
          queue[tail++] = near;
        }
        if (++spent % LABEL_STEP === 0) yield;
      }
      if (tail > largest) [largest, main] = [tail, next];
      next++;
    }
  }

  const cellAtEdge = (cell: number) => {
    const [column, row] = [cell % width, Math.floor(cell / width)];
    return column < 1 || row < 1 || column >= width - 1 || row >= width - 1;
  };

  const labelling = label();
  let labelled = false;

  /** Идёт вдоль отрезка, пока suits отвечает да. */
  const along = (from: Point, to: Point, suits: Suits) => {
    const count = Math.ceil(Math.hypot(to.x - from.x, to.y - from.y) / STRIDE);
    for (let i = 1; i < count; i++) if (!suits(cellAt(from.x + ((to.x - from.x) * i) / count, from.y + ((to.y - from.y) * i) / count))) return false;
    return true;
  };

  const isOpenCell = (cell: number) => cell >= 0 && !(read(cell) & CLOSED);
  const isOpen = (px: number, py: number) => isOpenCell(cellAt(px, py));

  const isMain = (cell: number) => isOpenCell(cell) && (!labelled || labels[cell] === main);
  const isClear = (from: Point, to: Point) => along(from, to, isOpenCell) && isOpen(to.x, to.y);

  /** Ближайшая подходящая клетка или -1, смотрит кругами до steps клеток. */
  const nearest = (px: number, py: number, steps: number, suits: Suits) => {
    const cell = cellAt(px, py);
    if (suits(cell)) return cell;
    for (let away = 1; away <= steps; away++)
      for (let i = 0; i < away * 8; i++) {
        const angle = (i * Math.PI) / (away * 4);
        const near = cellAt(px + Math.sin(angle) * away * CELL, py + Math.cos(angle) * away * CELL);
        if (suits(near)) return near;
      }
    return -1;
  };
  const openCellNear = (px: number, py: number) => {
    const cell = nearest(px, py, NEAR, isMain);
    return cell < 0 ? nearest(px, py, NEAR, isOpenCell) : cell;
  };

  return {
    width,
    size: cells.length,
    middle: { x, y, radius },
    cellAt,
    placeOf,
    isOpenCell,
    isOpen,
    /** Можно ли дойти отсюда до остального города. Пока карта не готова, верит любому свободному месту. */
    isConnected: (px: number, py: number) => isMain(cellAt(px, py)),
    /** Есть ли дорога хотя бы к месту рядом: ящик может стоять вплотную к стене. */
    isReachable: (px: number, py: number) => nearest(px, py, 2, isMain) >= 0,
    areJoined: (one: number, two: number) => !labelled || labels[one] === labels[two],
    /** Есть ли в этом квадрате хоть одно свободное место. */
    hasRoom(px: number, py: number, side: number) {
      for (let dx = 0; dx <= side; dx += CELL * 2) for (let dy = 0; dy <= side; dy += CELL * 2) if (isOpen(px + dx, py + dy)) return true;
      return false;
    },
    /** Свободно ли вокруг на away метров: для посадки. */
    isWide: (px: number, py: number, away: number) => isOpen(px, py) && [0, 1, 2, 3, 4, 5, 6, 7].every((i) => isOpen(px + Math.sin((i * Math.PI) / 4) * away, py + Math.cos((i * Math.PI) / 4) * away)),
    /** Пройти по прямой не мешают ни дома, ни вода, ни заборы. */
    isClear,
    /** Убирает лишние повороты: ведёт сразу к самой дальней точке, до которой дорога прямая. */
    straighten(points: Point[]) {
      const kept: Point[] = [];
      let from = points[0];
      for (let at = 0; at < points.length - 1; ) {
        let next = at + 1;
        for (let step = 2; step <= FARTHEST && at + step < points.length; step = Math.ceil(step * 1.5)) {
          if (!isClear(from, points[at + step])) break;
          next = at + step;
        }
        from = points[next];
        kept.push(from);
        at = next;
      }
      return kept;
    },
    /** Дома не закрывают обзор. Заборы и вода видеть не мешают. */
    sees: (from: Point, to: Point) => along(from, to, (cell: number) => cell < 0 || !(read(cell) & TALL)),
    /** Ближайшая свободная клетка или -1, лучше такая, откуда есть выход в город. */
    openCellNear,
    mainCellNear: (px: number, py: number) => nearest(px, py, FAR, isMain),
    get ready() {
      return labelled;
    },
    /** Готовит карту по кусочку за кадр. */
    prepare() {
      if (labelled) return;
      if (ahead < built.length) {
        for (let left = BLOCKS_STEP; left > 0 && ahead < built.length; ahead++) {
          if (built[ahead]) continue;
          buildBlock(ahead);
          left--;
        }
        return;
      }
      labelled = labelling.next().done!;
    },
    /** Заборы дворов приходят вместе с плиткой города, когда рядом игрок. Проверяет одну плитку за вызов. */
    refresh(turn: number) {
      const known = [...walls.keys()];
      if (!known.length) return;
      const tile = known[turn % known.length];
      const fresh = game.segs(tile);
      if (fresh === walls.get(tile)) return;
      walls.set(tile, fresh);
      for (const wall of fresh) if (isBarrier(wall)) closeWall(wall, 0, width, 0, width);
    },
    heightAt: (px: number, py: number, height = STREET) => game.ground(px, py, height + 1),
  };
};
