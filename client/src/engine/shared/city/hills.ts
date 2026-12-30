/** Рельеф. Вся игра считает землю плоской, а холмы добавляет вершинный шейдер (page/render/hills.ts): к высоте точки прибавляется высота земли под ней. */

/** Подпись в конце файла города: размеры сетки, шаг, угол и слово HILL. */
const FOOTER = 20;
const SIGNATURE = 0x4c4c4948;
/** во сколько раз сетка гуще той, что лежит в файле */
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
}

let hills: Hills | null = null;

export const getHills = () => hills;

/** Сгущает сетку втрое кубическим сплайном: склоны гладкие, ровная вода остаётся ровной. */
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
  const start = bytes.length - FOOTER - columns * rows * 4;
  const data = new DataView(bytes.buffer, bytes.byteOffset + start, columns * rows * 4);
  const readGrid = (from: number) => {
    const grid = new Float32Array(columns * rows);
    for (let row = 0; row < rows; row++) {
      let height = 0;
      for (let x = 0; x < columns; x++) grid[row * columns + x] = (height += data.getInt16((from + row * columns + x) * 2, true)) / 100;
    }
    return refine(grid, columns, rows);
  };
  const land = readGrid(0);
  let [lowest, highest] = [Infinity, -Infinity];
  for (const height of land) {
    lowest = Math.min(lowest, height);
    highest = Math.max(highest, height);
  }
  hills = {
    minX: footer.getInt32(8, true),
    minY: footer.getInt32(12, true),
    step: coarse / FINER,
    columns: (columns - 1) * FINER + 1,
    rows: (rows - 1) * FINER + 1,
    land,
    water: readGrid(columns * rows),
    lowest,
    levelStep: (highest - lowest) / 250,
  };
};

/** Высота земли над нулём города. Считает так же, как шейдер. */
export const hillAt = (x: number, y: number) => (hills ? sample(hills, hills.land, x, y) : 0);

/** Уровень воды; вдали от берега глубоко под землёй. */
export const waterHillAt = (x: number, y: number) => (hills ? sample(hills, hills.water, x, y) : 0);

const sample = ({ minX, minY, step, columns, rows }: Hills, land: Float32Array, x: number, y: number) => {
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
