import { getHills, hillAt, levelFor } from './hills.ts';
import type { Vec2 } from '../math/vec3.ts';

/** Центральная площадь Ижевска: что где стоит и чем вымощено. Метры игры, x на восток, y на север. */

/** Место модели: точка, куда смотрит фасад, в градусах от юга против часовой стрелки. */
export interface Site {
  x: number;
  y: number;
  turn: number;
}

export interface Kiosk extends Site {
  width: number;
  depth: number;
  sign: string;
  color: number[];
}

/** Начало у каждого здания: середина главного фасада. */
export const GOVERNMENT: Site = { x: 46379.75, y: 121.45, turn: -79.7 };
export const THEATRE: Site = { x: 46196.5, y: 40.3, turn: 186.2 };
export const PALACE: Site = { x: 46590.4, y: 82, turn: 9.1 };
export const MONUMENT: Site = { x: 45466, y: 20, turn: 95 };
/** Свято-Михайловский собор: здесь начало в середине, а не у фасада. */
export const CATHEDRAL: Site = { x: 45956.9, y: -269.9, turn: 5.4 };
export const TV_TOWER: Site = { x: 46436.1, y: -77.5, turn: 8 };
export const PERGOLA: Site = { x: 45908, y: 76, turn: 4 };
export const FOUNTAIN = { x: 46185, y: 93, turn: 5.5, width: 31, depth: 19 };

const RED = [176, 40, 36];
const GREEN = [44, 104, 74];
const BLUE = [40, 84, 132];
const SAND = [198, 142, 62];

const kiosk = (x: number, y: number, width: number, depth: number, turn: number, sign: string, color: number[]): Kiosk => ({ x, y, width, depth, turn, sign, color });

export const KIOSKS = [
  kiosk(45974.9, 28, 9.3, 3.8, 277, 'ШАУРМА', RED),
  kiosk(45962.8, 32.1, 6.6, 4, 277, 'КОФЕ', GREEN),
  kiosk(45954.3, 33.9, 5.6, 2.2, 186, 'ПРОКАТ', BLUE),
  kiosk(45941.2, 51.3, 6.9, 5.3, 96, 'ПЕРЕПЕЧИ', RED),
  kiosk(45912.9, 84.6, 6.7, 6, 4, 'КОФЕ', GREEN),
  kiosk(45915.7, 99, 8.2, 3.8, 3, 'ПЫШКИ', SAND),
  kiosk(45940.6, 101.6, 5.9, 4.1, 3, 'ГРИЛЬ', RED),
  kiosk(45946.9, 102.1, 3.6, 3.5, 5, 'ЧАЙ', GREEN),
  kiosk(46016.9, 103.2, 11.6, 3.2, 7, 'СУВЕНИРЫ', BLUE),
  kiosk(46047.7, 106.7, 11.6, 3.2, 5, 'ПИЦЦА', RED),
  kiosk(46100.8, 111.8, 11.6, 3.3, 4, 'ПЕРЕПЕЧИ', SAND),
  kiosk(46123.9, 114, 11.5, 3.3, 4, 'ЦВЕТЫ', GREEN),
  kiosk(46171.2, 118.2, 11.5, 3.2, 4, 'ХОТ-ДОГИ', RED),
  kiosk(46203.3, 122, 11.5, 3.3, 4, 'МОРОЖЕНОЕ', BLUE),
  kiosk(46076.4, 23.7, 3.8, 3, 95, 'ПЕРЕПЕЧИ', RED),
  kiosk(46076.5, 30.6, 2.6, 2.2, 185, 'ЧАЙ', BLUE),
];

/** Дома с карты, вместо которых стоят модели. */
export const REPLACED_HOUSES = new Set([
  28988606, 152841852, 1447620569, 63071820, 591657268, 63071824, 1394872055, 1394872056, 1394872057, 1394872058, 1395958630, 1423162132, 1423162133, 1423162134,
  1423162135, 1423162136, 1423162137, 1423162138, 1423162139, 1423162140, 1423162141, 1423162142, 1447619855, 1447619856, 1447619857, 1447620568,
]);

/** Высоту земли знает только страница: воркеру памятников она шлёт готовые ступени по этому списку. */
const STANDING: Site[] = [GOVERNMENT, THEATRE, PALACE, MONUMENT, CATHEDRAL, TV_TOWER, ...KIOSKS];

export const squareLevels = () => (getHills() ? STANDING.map(({ x, y }) => levelFor(hillAt(x, y))) : []);

export const levelOfSite = (levels: number[], site: Site) => levels[STANDING.indexOf(site)] ?? 0;

const SLABS = 'rgb(50,0,50)';
/** Тёмный гранит узнаёт шейдер земли: красного чуть больше, чем у светлых плит. */
const GRANITE = 'rgb(70,0,50)';
const LAWN = 'rgb(255,0,0)';

interface PavedArea {
  outline: number[];
  layer: number;
  isHole: number;
  maskColor: string;
}

const area = (outline: number[], layer: number, maskColor: string): PavedArea => ({ outline, layer, isHole: 0, maskColor });

const place = ({ x, y, turn }: Site, along: number, across: number): Vec2 => {
  const angle = (turn * Math.PI) / 180;
  return [x + along * Math.cos(angle) - across * Math.sin(angle), y + along * Math.sin(angle) + across * Math.cos(angle)];
};

/** Прямоугольник с серединой в точке; across смотрит на север. */
const rectangle = (site: Site, along: number, across: number, width: number, depth: number) =>
  [[-1, -1], [1, -1], [1, 1], [-1, 1]].flatMap(([a, b]) => place(site, along + (a! * width) / 2, across + (b! * depth) / 2));

const path = (points: Vec2[], width: number) =>
  points.slice(1).map(([bx, by], i) => {
    const [ax, ay] = points[i]!;
    const site = { x: (ax + bx) / 2, y: (ay + by) / 2, turn: (Math.atan2(by - ay, bx - ax) * 180) / Math.PI };
    return area(rectangle(site, 0, 0, Math.hypot(bx - ax, by - ay) + width / 2, width), 1, SLABS);
  });

const PLAZA = [
  45862, 46, 45976, 48, 46007, 52, 46068, 56, 46128, 56, 46142, 50, 46163, 47, 46166, 4, 46174, -4, 46240, 4, 46246, 44, 46300, 49, 46331, 52, 46325,
  94, 46309, 134, 46246, 129, 46152, 121, 46100, 117, 46038, 110, 46001, 106.5, 45972, 108, 45861, 99,
];
const PROMENADE = [45560, 27, 45690, 28, 45783, 35, 45816, 38, 45815, 69, 45795, 67, 45689, 57, 45560, 53];
const MONUMENT_YARD = [45444, 8, 45496, 11, 45526, 15, 45538, 26, 45524, 34, 45495, 32, 45443, 28];
/** Площадь у собора; газоны на ней игра берёт с карты. */
const CATHEDRAL_SQUARE = [45886, -212, 45960, -208, 46004, -212, 46012, -262, 46016, -295, 45977, -297, 45975, -358, 45910, -356, 45882, -290, 45882, -240];
const PALACE_YARD = [46571, 46, 46618, 53, 46614, 78, 46570, 72];
const GOVERNMENT_YARD = [46366, 158, 46381, 83, 46387, 84, 46373, 159];

/** Середина променада к пруду: газоны и деревья стоят рядами по обе стороны. */
const PROMENADE_AXIS: Site = { x: 45688, y: 46, turn: 3.4 };
const LAWNS = [-108, -72, -36, 0, 36, 72, 108].map((along) => (along > 90 ? along - 6 : along));

/** Земля под зданиями с отступом, чтобы на ней не выросли деревья: сдвиг от фасада и размер. */
const FOOTPRINTS: PavedArea[] = (
  [
    [GOVERNMENT, 0, 22, 78, 54],
    [THEATRE, -7, 50, 78, 108],
    [PALACE, 0.6, 7, 126, 28],
    [TV_TOWER, 0, 0, 16, 16],
  ] as [site: Site, along: number, behind: number, width: number, depth: number][]
).map(([site, along, behind, width, depth]) => area(rectangle(site, along, behind, width, depth), 1, 'rgb(0,0,0)'));

const octagon = ({ x, y, turn }: Site, reach: number) =>
  Array.from({ length: 8 }, (_, i) => ((turn + 22.5 + i * 45) * Math.PI) / 180).flatMap((angle) => [x + (Math.cos(angle) * reach) / Math.cos(Math.PI / 8), y + (Math.sin(angle) * reach) / Math.cos(Math.PI / 8)]);

/** Площадка вокруг собора и сам собор на ней. */
const CATHEDRAL_YARD = [area(octagon(CATHEDRAL, 32), 1, SLABS), area(octagon(CATHEDRAL, 23), 1, 'rgb(0,0,0)')];

const GARDEN = [46083, 67, 46126, 71, 46123, 102, 46080, 99];
const GARDEN_PATHS: Vec2[][] = [
  [[46082, 84], [46093, 83], [46099, 86], [46099, 100.5]],
  [[46093.5, 68], [46093.4, 71.5], [46099, 72], [46102, 83], [46115.5, 86], [46116, 101.5]],
  [[46110.5, 70], [46116.6, 73], [46118.5, 71], [46125, 72]],
  [[46099, 86], [46102, 83]],
  [[46115.5, 86], [46124.5, 85]],
];

/** В центре дорожки мощёные, грунтовые остаются в остальном городе. */
export const isPavedPath = (path: ArrayLike<number>) => path[0]! > 45300 && path[0]! < 46800 && path[1]! > -700 && path[1]! < 430;

/** Поперечные полосы вдоль южного края площади. */
const stripes = (from: Vec2, to: Vec2, step: number) => {
  const length = Math.hypot(to[0] - from[0], to[1] - from[1]);
  const site = { x: from[0], y: from[1], turn: (Math.atan2(to[1] - from[1], to[0] - from[0]) * 180) / Math.PI };
  return Array.from({ length: Math.floor(length / step) }, (_, i) => area(rectangle(site, (i + 0.5) * step, i % 3, 1, 7 + (i % 2)), 1, GRANITE));
};

export const squarePavedAreas: PavedArea[] = [
  ...[PLAZA, PROMENADE, MONUMENT_YARD, CATHEDRAL_SQUARE].map((outline) => area(outline, 0, SLABS)),
  ...[PALACE_YARD, GOVERNMENT_YARD].map((outline) => area(outline, 1, SLABS)),
  ...FOOTPRINTS,
  ...CATHEDRAL_YARD,
  area(GARDEN, 1, LAWN),
  ...GARDEN_PATHS.flatMap((points) => path(points, 1.7)),
  ...LAWNS.flatMap((along) => [-9.5, 9.5].map((across) => area(rectangle(PROMENADE_AXIS, along, across, 28, 6), 1, LAWN))),
  area(rectangle(FOUNTAIN, 0, 0, FOUNTAIN.width + 5, FOUNTAIN.depth + 5), 1, GRANITE),
  area(rectangle(FOUNTAIN, 0, 0, FOUNTAIN.width + 3, FOUNTAIN.depth + 3), 1, SLABS),
  area(rectangle(FOUNTAIN, 0, 0, FOUNTAIN.width, FOUNTAIN.depth), 1, GRANITE),
  ...stripes([46176, 73], [46316, 89], 3),
  ...stripes([45872, 53], [45968, 57], 3),
];

const grid = (site: Site, columns: number, rows: number, step: number) =>
  Array.from({ length: columns * rows }, (_, i) => place(site, ((i % columns) - (columns - 1) / 2) * step, (Math.floor(i / columns) - (rows - 1) / 2) * step));

/** Деревья в круглых скамьях посреди плит. */
export const BENCH_TREES: Vec2[] = [
  ...grid({ x: 46036, y: 80, turn: 5.5 }, 5, 3, 11),
  ...Array.from({ length: 6 }, (_, i): Vec2 => [46226 + i * 15, 108 + i * 1.5]),
  ...Array.from({ length: 6 }, (_, i): Vec2 => [46228 + i * 15, 88 + i * 1.5]),
];

export const squareTrees: Vec2[] = [
  ...BENCH_TREES,
  ...([[46089, 76], [46088, 93], [46106, 77], [46108, 95], [46120, 78], [46120, 94], [46094, 96], [46112, 78]] as Vec2[]),
  ...LAWNS.flatMap((along) => [-9.5, 9.5].flatMap((across) => [-9, 0, 9].map((shift) => place(PROMENADE_AXIS, along + shift, across)))),
];

/** Струи сухого фонтана: место, сила, вид. */
export const squareJets = [
  ...grid(FOUNTAIN, 9, 5, 3.4).map(([x, y], i) => [x, y, i % 9 === 4 ? 5 : i % 2 ? 2 : 1, 1]),
  [FOUNTAIN.x, FOUNTAIN.y, 12, 1],
];
