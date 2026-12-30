import { buildCliffGrid } from './cliffs.ts';
import type { CliffGrid } from './cliffs.ts';

/** Рельеф. Вся игра считает землю плоской, а холмы добавляет вершинный шейдер (page/render/hills.ts): к высоте точки прибавляется высота земли под ней. */

/** Подпись в конце файла города: размеры сетки воды, её шаг, угол и слово HILL. */
const FOOTER = 20;
const SIGNATURE = 0x4c4c4948;
/** во сколько раз сетка земли гуще сетки воды */
const FINER = 3;

export interface Hills {
  minX: number;
  minY: number;
  step: number;
  columns: number;
  rows: number;
  /** высота земли, метры */
  land: Float32Array<ArrayBuffer>;
  /** высота воды; вдали от берега она глубоко под землёй */
  water: Float32Array<ArrayBuffer>;
  /** дом стоит на одной из 250 ступеней: номер ступени помещается в байт вершины */
  lowest: number;
  levelStep: number;
  /** частая сетка вдоль обрывов, она главнее общей */
  cliffs: CliffGrid;
}

let hills: Hills | null = null;

export const getHills = () => hills;

/** Сгущает сетку воды втрое кубическим сплайном: ровная вода остаётся ровной. Землю так не сгущаем: сплайн съедает обрывы. */
const refine = (source: Float32Array, columns: number, rows: number) => {
  const wide = (columns - 1) * FINER + 1;
  const tall = (rows - 1) * FINER + 1;
  const weights = Array.from({ length: FINER }, (_, i) => {
    const t = i / FINER;
    return [(1 - t) ** 3 / 6, (3 * t ** 3 - 6 * t * t + 4) / 6, (-3 * t ** 3 + 3 * t * t + 3 * t + 1) / 6, t ** 3 / 6];
  });
  const blend = (from: Float32Array, at: number, stride: number, index: number, count: number, w: number[]) => {
    let sum = 0;
    for (let k = 0; k < 4; k++) sum += w[k]! * from[at + Math.max(0, Math.min(count - 1, index + k - 1)) * stride]!;
    return sum;
  };
  const rowsDone = new Float32Array(wide * rows);
  for (let row = 0; row < rows; row++)
    for (let x = 0; x < wide; x++) rowsDone[row * wide + x] = blend(source, row * columns, 1, (x / FINER) | 0, columns, weights[x % FINER]!);
  const result = new Float32Array(wide * tall);
  for (let y = 0; y < tall; y++)
    for (let x = 0; x < wide; x++) result[y * wide + x] = blend(rowsDone, x, wide, (y / FINER) | 0, rows, weights[y % FINER]!);
  return result;
};

/** Достаёт рельеф из хвоста файла города; у города без хвоста рельефа нет. */
export const readHills = (bytes: Uint8Array) => {
  hills = null;
  const footer = new DataView(bytes.buffer, bytes.byteOffset + bytes.length - FOOTER, FOOTER);
  if (footer.getUint32(16, true) !== SIGNATURE) return;
  const [columns, rows, coarse] = [footer.getUint16(0, true), footer.getUint16(2, true), footer.getUint16(4, true)];
  const [wide, tall] = [(columns - 1) * FINER + 1, (rows - 1) * FINER + 1];
  const landSize = wide * tall;
  const size = (landSize + columns * rows) * 2;
  const data = new DataView(bytes.buffer, bytes.byteOffset + bytes.length - FOOTER - size, size);
  const readGrid = (from: number, width: number, height: number) => {
    const grid = new Float32Array(width * height);
    for (let row = 0; row < height; row++) {
      let level = 0;
      for (let x = 0; x < width; x++) grid[row * width + x] = (level += data.getInt16((from + row * width + x) * 2, true)) / 100;
    }
    return grid;
  };
  const land = readGrid(0, wide, tall);
  let [lowest, highest] = [Infinity, -Infinity];
  for (const height of land) {
    lowest = Math.min(lowest, height);
    highest = Math.max(highest, height);
  }
  const grid = { minX: footer.getInt32(8, true), minY: footer.getInt32(12, true), step: coarse / FINER, columns: wide, rows: tall };
  hills = {
    ...grid,
    land,
    water: refine(readGrid(landSize, columns, rows), columns, rows),
    lowest,
    levelStep: (highest - lowest) / 250,
    cliffs: buildCliffGrid((x, y) => sample(grid, land, x, y)),
  };
};

/** Высота земли над нулём города. Считает так же, как шейдер. */
export const hillAt = (x: number, y: number) => {
  if (!hills) return 0;
  return isByCliff(x, y) ? sample(hills.cliffs, hills.cliffs.land, x, y) : sample(hills, hills.land, x, y);
};

/** Лежит ли точка на частой сетке у обрыва. */
export const isByCliff = (x: number, y: number) => {
  if (!hills) return false;
  const { minX, minY, step, columns, rows } = hills.cliffs;
  return x > minX && y > minY && x < minX + (columns - 1) * step && y < minY + (rows - 1) * step;
};

/** Задевает ли квадратная плитка частую сетку у обрыва. */
export const touchesCliffs = (x: number, y: number, size: number) => {
  if (!hills) return false;
  const { minX, minY, step, columns, rows } = hills.cliffs;
  return x + size > minX && y + size > minY && x < minX + (columns - 1) * step && y < minY + (rows - 1) * step;
};

/** Уровень воды; вдали от берега глубоко под землёй. */
export const waterHillAt = (x: number, y: number) => (hills ? sample(hills, hills.water, x, y) : 0);

type Grid = Pick<Hills, 'minX' | 'minY' | 'step' | 'columns' | 'rows'>;

const sample = ({ minX, minY, step, columns, rows }: Grid, land: Float32Array, x: number, y: number) => {
  const u = Math.max(0, Math.min(columns - 1.001, (x - minX) / step));
  const v = Math.max(0, Math.min(rows - 1.001, (y - minY) / step));
  const [i, j] = [Math.floor(u), Math.floor(v)];
  const [s, t] = [u - i, v - j];
  const at = j * columns + i;
  return (land[at]! * (1 - s) + land[at + 1]! * s) * (1 - t) + (land[at + columns]! * (1 - s) + land[at + columns + 1]! * s) * t;
};

/** Ступень, ближайшая к этой высоте: 1..251, ноль значит «идёт по земле». */
export const levelFor = (height: number) => (hills ? 1 + Math.round((height - hills.lowest) / hills.levelStep) : 0);

export const heightOfLevel = (level: number) => (hills ? hills.lowest + (level - 1) * hills.levelStep : 0);
