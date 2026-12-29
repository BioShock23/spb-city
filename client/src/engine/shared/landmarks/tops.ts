/** сетка памятника: вершины по четыре числа, вторая ось вверх, и тройки вершин */
interface SolidMesh {
  positions: ArrayLike<number>;
  indices: ArrayLike<number>;
}

/** высоты по клеткам в виде, в котором их пересылает воркер */
export interface PackedTops {
  keys: Float64Array;
  heights: Float32Array;
}


const CELL = 4;
const ROW = 65536;
const HALF = ROW / 2;
const LOWEST = 3;
const STEP = 3;

const keyAt = (x: number, y: number) => (Math.floor(y / CELL) + HALF) * ROW + Math.floor(x / CELL) + HALF;

/** верх памятников по клеткам четыре на четыре метра: собирает воркер, пока треугольники ещё у него */
export function createTopsCollector() {
  const tops = new Map<number, number>();
  const mark = (x: number, height: number, z: number) => {
    const key = keyAt(x, -z);
    if (height > (tops.get(key) ?? LOWEST)) {
      tops.set(key, height);
    }
  };
  return {
    /** p: вершины по четыре числа, вторая ось вверх, i: тройки вершин */
    add({ positions: points, indices }: SolidMesh) {
      for (let at = 0; at < indices.length; at += 3) {
        const [a, b, c] = [indices[at] * 4, indices[at + 1] * 4, indices[at + 2] * 4];
        const [ax, ay, az] = [points[a], points[a + 1], points[a + 2]];
        const [bx, by, bz] = [points[b] - ax, points[b + 1] - ay, points[b + 2] - az];
        const [cx, cy, cz] = [points[c] - ax, points[c + 1] - ay, points[c + 2] - az];
        if (ay + Math.max(0, by, cy) <= LOWEST) {
          continue;
        }
        const longest = Math.max(Math.abs(bx), Math.abs(bz), Math.abs(cx), Math.abs(cz), Math.abs(bx - cx), Math.abs(bz - cz));
        const steps = Math.max(1, Math.ceil(longest / STEP));
        for (let i = 0; i <= steps; i++) {
          for (let j = 0; j <= steps - i; j++) {
            const u = i / steps;
            const v = j / steps;
            mark(ax + bx * u + cx * v, ay + by * u + cy * v, az + bz * u + cz * v);
          }
        }
      }
    },
    pack: () => ({ keys: Float64Array.from(tops.keys()), heights: Float32Array.from(tops.values()) }),
  };
}

export function createLandmarkTops() {
  const tops = new Map<number, number>();
  return {
    add({ keys, heights }: PackedTops) {
      keys.forEach((key: number, index: number) => tops.set(key, Math.max(heights[index], tops.get(key) ?? 0)));
    },
    /** верх памятника в точке или -1, если его здесь нет */
    at: (x: number, y: number) => tops.get(keyAt(x, y)) ?? -1,
  };
}
