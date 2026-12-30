import { clamp, lerp } from '../math/scalar.ts';
import { vectorLength } from '../math/vector-length.ts';

const smoothStep = (from: number, to: number, value: number) => {
  const t = clamp((value - from) / (to - from), 0, 1);
  return t * t * (3 - 2 * t);
};

/** Обрыв у пруда: травяная стена между нижней набережной и верхней улицей. Общая сетка рельефа для него слишком редкая, поэтому вдоль обрыва лежит своя. */

/** точка кромки: место, высота земли под обрывом и над ним */
type Station = readonly [x: number, y: number, foot: number, top: number];

export interface CliffStair {
  /** нижняя и верхняя точка марша */
  from: readonly [x: number, y: number];
  to: readonly [x: number, y: number];
  halfWidth: number;
  flights: number;
}

interface Cliff {
  /** ось обрыва, низ слева по ходу */
  line: readonly Station[];
  stairs: readonly CliffStair[];
}

/** Кромка и лестницы сняты с карты OpenStreetMap: natural=cliff и highway=steps у набережной Дудина. */
export const CLIFFS: readonly Cliff[] = [
  {
    line: [
      [45296, 420, 97, 107],
      [45312, 330, 97, 111],
      [45333, 271, 97, 113],
      [45350, 167, 97, 115],
      [45359, 60, 97, 116],
      [45360, -100, 97, 117],
      [45362, -225, 97, 118],
      [45392, -262, 98, 118],
      [45399, -310, 98, 118],
      [45412, -370, 99, 118],
      [45430, -420, 100, 118],
      [45442, -480, 101, 116],
      [45439, -560, 102, 114],
      [45430, -640, 103, 111],
    ],
    stairs: [
      { from: [45340, 17], to: [45371, 18], halfWidth: 7, flights: 4 },
      { from: [45341, -216], to: [45372, -216], halfWidth: 2, flights: 5 },
    ],
  },
  {
    line: [
      [45488, -430, 118, 125],
      [45488, -560, 114, 122],
      [45484, -650, 112, 122],
      [45480, -720, 111, 121],
      [45476, -800, 109, 119],
      [45476, -860, 108, 118],
      [45490, -905, 108, 118],
      [45502, -935, 109, 116],
    ],
    stairs: [{ from: [45462, -856], to: [45484, -855], halfWidth: 2.5, flights: 3 }],
  },
];

/** полуширина стены на метр высоты: уклон около 70 градусов */
const HALF_FACE = 0.18;
/** на концах обрыв сходит на нет */
const END_FADE = 40;
/** как далеко от кромки земля подстраивается под обрыв */
const REACH = 90;
const STEP = 2;

export interface CliffGrid {
  minX: number;
  minY: number;
  step: number;
  columns: number;
  rows: number;
  land: Float32Array<ArrayBuffer>;
  /** высоты концов лестниц в порядке CLIFFS */
  stairs: StairEnds[];
}

export interface StairEnds {
  stair: CliffStair;
  low: number;
  high: number;
}

interface Nearest {
  /** расстояние от кромки: минус внизу, плюс наверху */
  across: number;
  foot: number;
  top: number;
  /** метры до ближайшего конца */
  toEnd: number;
}

const lengthsOf = (line: readonly Station[]) => {
  const passed = [0];
  for (let i = 1; i < line.length; i++) passed.push(passed[i - 1]! + vectorLength(line[i]![0] - line[i - 1]![0], line[i]![1] - line[i - 1]![1]));
  return passed;
};

const nearestOf = (line: readonly Station[], passed: number[], x: number, y: number): Nearest => {
  let best = Infinity;
  const found: Nearest = { across: 0, foot: 0, top: 0, toEnd: 0 };
  for (let i = 1; i < line.length; i++) {
    const [ax, ay, footA, topA] = line[i - 1]!;
    const [bx, by, footB, topB] = line[i]!;
    const [dx, dy] = [bx - ax, by - ay];
    const t = clamp(((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy), 0, 1);
    const distance = vectorLength(x - ax - dx * t, y - ay - dy * t);
    if (distance >= best) continue;
    best = distance;
    const along = passed[i - 1]! + t * vectorLength(dx, dy);
    found.across = dx * (y - ay) - dy * (x - ax) > 0 ? distance : -distance;
    found.foot = lerp(footA, footB, t);
    found.top = lerp(topA, topB, t);
    found.toEnd = Math.min(along, passed.at(-1)! - along);
  }
  return found;
};

/** доля марша, которую занимает площадка */
const LANDING = 0.2;

/** Высота марша в долях подъёма: ступени, между ними ровные площадки. */
export const climbOf = (stair: Pick<CliffStair, 'flights'>, t: number) => {
  const flight = Math.min(stair.flights - 1, Math.floor(clamp(t, 0, 1) * stair.flights));
  return (flight + Math.min(1, (clamp(t, 0, 1) * stair.flights - flight) / (1 - LANDING))) / stair.flights;
};

const onStair = ({ from, to }: CliffStair, x: number, y: number) => {
  const [dx, dy] = [to[0] - from[0], to[1] - from[1]];
  const length = vectorLength(dx, dy);
  return { t: ((x - from[0]) * dx + (y - from[1]) * dy) / (length * length), across: ((y - from[1]) * dx - (x - from[0]) * dy) / length };
};

type Height = (x: number, y: number) => number;

const shapeWall = (cliff: Cliff, base: Height): Height => {
  const passed = lengthsOf(cliff.line);
  return (x, y) => {
    const ground = base(x, y);
    const { across, foot, top, toEnd } = nearestOf(cliff.line, passed, x, y);
    if (Math.abs(across) > REACH) return ground;
    const half = (top - foot) * HALF_FACE;
    const wall = across < -half ? Math.min(ground, foot) : across > half ? Math.max(ground, top) : lerp(foot, top, (across + half) / (2 * half));
    const share = smoothStep(0, END_FADE, toEnd) * (1 - smoothStep(REACH * 0.55, REACH, Math.abs(across)));
    return lerp(ground, wall, share);
  };
};

const layStairs = (stairs: StairEnds[], base: Height): Height => (x, y) => {
  for (const { stair, low, high } of stairs) {
    const { across, t } = onStair(stair, x, y);
    if (Math.abs(across) < stair.halfWidth + STEP && t > 0 && t < 1) return lerp(low, high, climbOf(stair, t));
  }
  return base(x, y);
};

const PLANNED = CLIFFS.map((cliff) => ({ ...cliff, passed: lengthsOf(cliff.line) }));

const WALL_EDGE = 2.2;
const STAIR_EDGE = 0.9;

/** Какой длины может быть ребро земли в этом месте, чтобы треугольники легли на стену и не протыкали ступени. */
export const groundEdgeAt = (x: number, y: number) => {
  let edge = Infinity;
  for (const { line, stairs, passed } of PLANNED) {
    for (const stair of stairs) {
      const { across, t } = onStair(stair, x, y);
      if (Math.abs(across) < stair.halfWidth + STEP && Math.abs(t - 0.5) < 0.56) return STAIR_EDGE;
    }
    const { across, foot, top } = nearestOf(line, passed, x, y);
    if (Math.abs(across) < (top - foot) * HALF_FACE + STEP * 2) edge = WALL_EDGE;
  }
  return edge;
};

/** Стена обрыва и лестницы: здесь ничего не растёт и не стоит. */
export const isOnCliff = (x: number, y: number) =>
  PLANNED.some(({ line, stairs, passed }) => {
    const { across, foot, top, toEnd } = nearestOf(line, passed, x, y);
    if (toEnd > END_FADE / 2 && Math.abs(across) < (top - foot) * HALF_FACE + WALL_FRINGE) return true;
    return stairs.some((stair) => {
      const place = onStair(stair, x, y);
      return Math.abs(place.across) < stair.halfWidth + STEP && place.t > 0 && place.t < 1;
    });
  });

/** Точка на лестнице: землю под ступенями не рисуем. */
export const isUnderStair = (x: number, y: number) =>
  CLIFFS.some(({ stairs }) =>
    stairs.some((stair) => {
      const { across, t } = onStair(stair, x, y);
      return Math.abs(across) < stair.halfWidth + WALL_GAP && t > 0 && t < 1;
    }),
  );

/** Строит частую сетку вокруг обрывов поверх общего рельефа. */
export const buildCliffGrid = (base: (x: number, y: number) => number): CliffGrid => {
  const stations = CLIFFS.flatMap(({ line }) => line);
  const margin = REACH + STEP * 2;
  const minX = Math.min(...stations.map(([x]) => x)) - margin;
  const minY = Math.min(...stations.map(([, y]) => y)) - margin;
  const columns = Math.ceil((Math.max(...stations.map(([x]) => x)) + margin - minX) / STEP) + 1;
  const rows = Math.ceil((Math.max(...stations.map(([, y]) => y)) + margin - minY) / STEP) + 1;
  const walled = CLIFFS.reduce((below, cliff) => shapeWall(cliff, below), base);
  const stairs = CLIFFS.flatMap((cliff) => cliff.stairs.map((stair) => ({ stair, low: walled(...stair.from), high: walled(...stair.to) })));
  const heightAt = layStairs(stairs, walled);
  const land = new Float32Array(columns * rows);
  for (let row = 0; row < rows; row++) for (let column = 0; column < columns; column++) land[row * columns + column] = heightAt(minX + column * STEP, minY + row * STEP);
  return { minX, minY, step: STEP, columns, rows, land, stairs };
};

type Wall = [x1: number, y1: number, x2: number, y2: number];

/** шаг, с которым кромка режется на стены */
const WALL_STEP = 6;
const WALL_GAP = 0.3;
/** насколько видимый склон шире самой стены: сетка сглаживает его края */
const WALL_FRINGE = 2.5;

type Ring = (readonly [x: number, y: number])[];

export interface CliffPlan {
  /** куски стены между лестницами */
  walls: Ring[];
  /** те же куски вместе с краями склона */
  slopes: Ring[];
  stairs: Ring[];
}

/** Обрыв на плане: замкнутые контуры стены и лестниц. */
export const planCliffs = (): CliffPlan => {
  const walls: Ring[] = [];
  const slopes: Ring[] = [];
  for (const { line, stairs, passed } of PLANNED) {
    const pointAt = (along: number, side: number, margin = WALL_GAP) => {
      const i = clamp(passed.findIndex((length) => length >= along), 1, line.length - 1);
      const [ax, ay, footA, topA] = line[i - 1]!;
      const [bx, by, footB, topB] = line[i]!;
      const length = passed[i]! - passed[i - 1]!;
      const t = (along - passed[i - 1]!) / length;
      const out = side * (lerp(topA - footA, topB - footB, t) * HALF_FACE + margin);
      return [lerp(ax, bx, t) - ((by - ay) / length) * out, lerp(ay, by, t) + ((bx - ax) / length) * out] as const;
    };
    const isOpen = (along: number) =>
      stairs.some((stair) => {
        const { across, t } = onStair(stair, ...pointAt(along, 0));
        return Math.abs(across) < stair.halfWidth + WALL_GAP && Math.abs(t - 0.5) < 1;
      });
    const close = (from: number, to: number) => {
      const count = Math.max(1, Math.ceil((to - from) / WALL_STEP));
      const stops = Array.from({ length: count + 1 }, (_, i) => lerp(from, to, i / count));
      const back = stops.toReversed();
      const ringOf = (margin: number): Ring => [...stops.map((along) => pointAt(along, -1, margin)), ...back.map((along) => pointAt(along, 1, margin))];
      walls.push(ringOf(WALL_GAP));
      slopes.push(ringOf(WALL_FRINGE));
    };
    const last = passed.at(-1)! - END_FADE * 0.6;
    let start: number | null = null;
    for (let along = END_FADE * 0.6; along <= last; along += 0.25) {
      if (!isOpen(along)) start ??= along;
      else if (start !== null) {
        close(start, along);
        start = null;
      }
    }
    if (start !== null) close(start, last);
  }
  return { walls, slopes, stairs: CLIFFS.flatMap(({ stairs }) => stairs.map(outlineOfStair)) };
};

const outlineOfStair = ({ from, to, halfWidth }: CliffStair): Ring => {
  const length = vectorLength(to[0] - from[0], to[1] - from[1]);
  const [nx, ny] = [(-(to[1] - from[1]) / length) * (halfWidth + WALL_GAP), ((to[0] - from[0]) / length) * (halfWidth + WALL_GAP)];
  return [
    [from[0] - nx, from[1] - ny],
    [to[0] - nx, to[1] - ny],
    [to[0] + nx, to[1] + ny],
    [from[0] + nx, from[1] + ny],
  ];
};

/** Стены, которые не пускают на обрыв: контуры его кусков и бока лестниц. */
export const cliffWalls = (): { outlines: Wall[]; sides: Wall[] } => {
  const { walls, stairs } = planCliffs();
  return {
    outlines: walls.flatMap((ring) => ring.map(([x, y], i): Wall => [x, y, ...ring[(i + 1) % ring.length]!])),
    sides: stairs.flatMap(([a, b, c, d]): Wall[] => [
      [...a!, ...b!],
      [...d!, ...c!],
    ]),
  };
};
