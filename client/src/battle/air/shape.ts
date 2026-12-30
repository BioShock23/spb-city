/** номера четырёх вершин по кругу */
export type Quad = [a: number, b: number, c: number, d: number];

/** сечение: at, где вдоль корпуса, y, на какой высоте, width и height, половины размеров, power, насколько угловатое */
export interface Section {
  at: number;
  y?: number;
  width: number;
  height: number;
  power?: number;
}


const { cos, hypot, max, min, sin, sqrt, PI } = Math;

const minus = (a: number[], b: number[]) => a.map((value: number, i: number) => value - b[i]);
const cross = ([a, b, c]: number[], [x, y, z]: number[]) => [b * z - c * y, c * x - a * z, a * y - b * x];
const unit = (vector: number[]) => {
  const length = hypot(...vector) || 1;
  return vector.map((value: number) => value / length);
};

/** Цвет #rrggbb в линейном свете, в котором считают шейдеры. */
export const paint = (color: string) => [1, 3, 5].map((at) => (parseInt(color.slice(at, at + 2), 16) / 255) ** 2.2);

/**
 * Собирает сетку из простых форм. Оси формы: x вправо, y вверх, вперёд значит -z.
 * У каждой вершины есть ещё look: что угодно для шейдера, одинаковой длины по всей сетке.
 */
export const createShape = () => {
  const [position, normal, look, index]: number[][] = [[], [], [], []];

  const vertex = (point: number[], side: number[], extra: number[]) => {
    position.push(...point);
    normal.push(...side);
    look.push(...extra);
    return position.length / 3 - 1;
  };

  const shape = {
    vertex,
    quad: (a: number, b: number, c: number, d: number) => index.push(a, b, c, a, c, d),
    /** Поверхность по рядам точек, гладкая. lookAt(row, column) отвечает за look вершины. */
    surface(rows: number[][][], lookAt: (row: number, column: number) => number[], { closed = false } = {}) {
      const count = rows[0].length;
      const column = (i: number) => (closed ? (i + count) % count : max(0, min(count - 1, i)));
      const ids = rows.map((points, row: number) =>
        points.map((point, i: number) => {
          const along = minus(rows[min(rows.length - 1, row + 1)][i], rows[max(0, row - 1)][i]);
          const across = minus(points[column(i + 1)], points[column(i - 1)]);
          return vertex(point, unit(cross(along, across)), lookAt(row, i));
        }));
      for (let row = 0; row + 1 < rows.length; row++)
        for (let i = 0; i < count - (closed ? 0 : 1); i++) shape.quad(ids[row][i], ids[row + 1][i], ids[row + 1][column(i + 1)], ids[row][column(i + 1)]);
    },
    /** Плоский многоугольник, выпуклый. */
    face(points: number[][], extra: number[]) {
      const side = unit(cross(minus(points[1], points[0]), minus(points[2], points[0])));
      const ids = points.map((point) => vertex(point, side, extra));
      for (let i = 1; i + 1 < ids.length; i++) index.push(ids[0], ids[i], ids[i + 1]);
    },
    box([x, y, z]: number[], [width, height, length]: number[], extra: number[]) {
      const corner = (i: number) => [x + (i & 1 ? 0.5 : -0.5) * width, y + (i & 2 ? 0.5 : -0.5) * height, z + (i & 4 ? 0.5 : -0.5) * length];
      for (const side of [[0, 2, 3, 1], [4, 5, 7, 6], [0, 4, 6, 2], [1, 3, 7, 5], [2, 6, 7, 3], [0, 1, 5, 4]]) shape.face(side.map(corner), extra);
    },
    /** Труба от точки к точке. */
    tube(from: number[], to: number[], radius: number, extra: number[], sides = 6, end = radius) {
      const along = unit(minus(to, from));
      const right = unit(cross(along, Math.abs(along[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0]));
      const up = cross(right, along);
      const ring = (center: number[], size: number) =>
        Array.from({ length: sides }, (_, i) => {
          const [c, s] = [cos((i / sides) * 2 * PI) * size, sin((i / sides) * 2 * PI) * size];
          return center.map((value: number, axis: number) => value + right[axis] * c + up[axis] * s);
        });
      const [first, last] = [ring(from, radius), ring(to, end)];
      shape.surface([first, last], () => extra, { closed: true });
      if (radius > 0.03) shape.face([...first].reverse(), extra);
      if (end > 0.03) shape.face(last, extra);
    },
    get data() {
      return { position, normal, look, index };
    },
  };
  return shape;
};

/** Сечение корпуса: от круга (power 2) до скруглённого прямоугольника (power 4 и больше). */
export const outline = ({ at, y = 0, width, height, power = 2 }: Section, sides: number) =>
  Array.from({ length: sides }, (_, i) => {
    const [c, s] = [cos((i / sides) * 2 * PI), sin((i / sides) * 2 * PI)];
    const size = (Math.abs(c) ** power + Math.abs(s) ** power) ** (-1 / power);
    return [c * size * width, y + s * size * height, -at];
  });

/** Профиль крыла: замкнутый ряд точек [вдоль хорды от 0 спереди до 1, вверх в долях хорды]. */
export const wingSection = (thickness: number, points: number) => {
  const half = (share: number) => 5 * thickness * (0.2969 * sqrt(share) - 0.126 * share - 0.3516 * share ** 2 + 0.2843 * share ** 3 - 0.1015 * share ** 4);
  const shares = Array.from({ length: points + 1 }, (_, i) => (1 - cos((i / points) * PI)) / 2);
  return [...shares.map((share) => [share, half(share) * 1.25]), ...shares.slice(1, -1).reverse().map((share) => [share, -half(share) * 0.75])];
};
