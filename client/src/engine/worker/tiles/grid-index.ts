// @ts-nocheck
import { CITY_MIN_X, CITY_MIN_Y, TILE_COLUMNS, TILE_ROWS, TILE_SIZE } from '../../shared/city/grid.ts';
import { releaseBuffer } from '../../shared/geometry/mesh-unpack.ts';

const forEachGridCell = (x0: number, y0: number, x1: number, y1, pad, visit) => {
  const firstColumn = Math.max(0, Math.floor((x0 - pad - CITY_MIN_X) / TILE_SIZE));
  const lastColumn = Math.min(TILE_COLUMNS - 1, Math.floor((x1 + pad - CITY_MIN_X) / TILE_SIZE));
  const firstRow = Math.max(0, Math.floor((y0 - pad - CITY_MIN_Y) / TILE_SIZE));
  const lastRow = Math.min(TILE_ROWS - 1, Math.floor((y1 + pad - CITY_MIN_Y) / TILE_SIZE));
  for (let row = firstRow; row <= lastRow; row++) {
    for (let column = firstColumn; column <= lastColumn; column++) {
      visit(row * TILE_COLUMNS + column);
    }
  }
};

/** раскладывает объекты по клеткам по их точкам */
export const bucketByGrid = (items, getPoints, pad: number) => {
  const grid = new Map();
  items.forEach((item, unused) => {
    const points = getPoints(item);
    let minX = 1000000000;
    let minY = 1000000000;
    let maxX = -1000000000;
    let maxY = -1000000000;
    for (let i = 0; i < points.length; i += 2) {
      minX = Math.min(minX, points[i]);
      maxX = Math.max(maxX, points[i]);
      minY = Math.min(minY, points[i + 1]);
      maxY = Math.max(maxY, points[i + 1]);
    }
    forEachGridCell(minX, minY, maxX, maxY, pad, (key) => {
      let bucket = grid.get(key);
      if (!bucket) {
        grid.set(key, (bucket = []));
      }
      bucket.push(item);
    });
  });
  return grid;
};

/** растущий типизированный массив с повторным использованием */
export const PooledArray = class PooledArray {
  constructor(ArrayType, capacity) {
    this.arrayType = ArrayType;
    this.freeArrays = PooledArray.free.get(ArrayType) || [];
    PooledArray.free.set(ArrayType, this.freeArrays);
    this.a = this.freeArrays.pop() || new ArrayType(capacity);
    this.count = 0;
  }
  static free = new Map();
  get length() {
    return this.count;
  }
  need(extra: number) {
    if (this.count + extra > this.a.length) {
      const grown = new this.arrayType(this.a.length * 2);
      grown.set(this.a);
      releaseBuffer(this.a.buffer);
      this.a = grown;
    }
  }
  pushTriangle(first, second, third) {
    this.need(3);
    const array = this.a;
    array[this.count++] = first;
    array[this.count++] = second;
    array[this.count++] = third;
  }
  push(...values) {
    this.need(values.length);
    for (let i = 0; i < values.length; i++) {
      this.a[this.count++] = values[i];
    }
  }
  end(count: number) {
    return Array.from(this.a.subarray(this.count - count, this.count));
  }
  done() {
    const array = this.a;
    if (array) {
      this.a = null;
      this.count = 0;
      if (array.byteLength <= 1 << 21 && this.freeArrays.length < 8) {
        this.freeArrays.push(array);
      } else {
        releaseBuffer(array.buffer);
      }
    }
  }
};

/** ленивый пространственный индекс объектов по клеткам */
export const createGridIndex = (count: number, getBounds, pad: number, getItem) => {
  const starts = new Uint32Array(TILE_COLUMNS * TILE_ROWS + 1);
  const forEachCell = (visit) => {
    for (let i = 0; i < count; i++) {
      forEachGridCell(...getBounds(i), pad, (key) => visit(key, i));
    }
  };
  forEachCell((key: number) => starts[key + 1]++);
  for (let i = 0; i < TILE_COLUMNS * TILE_ROWS; i++) {
    starts[i + 1] += starts[i];
  }
  const members = new Uint32Array(starts[TILE_COLUMNS * TILE_ROWS]);
  const cursors = starts.slice();
  forEachCell((key: number, i: number) => (members[cursors[key]++] = i));
  const extras = new Map();
  const cache = new Map();
  return {
    add(key, added) {
      const existing = extras.get(key);
      if (existing) {
        existing.push(...added);
      } else {
        extras.set(key, added);
      }
    },
    get(key: number) {
      if (!(key >= 0 && key < TILE_COLUMNS * TILE_ROWS)) {
        return;
      }
      let result = cache.get(key);
      if (result) {
        return result;
      }
      if (cache.size > 24) {
        cache.clear();
      }
      cache.set(key, (result = []));
      for (let i = starts[key]; i < starts[key + 1]; i++) {
        result.push(getItem(members[i]));
      }
      const added = extras.get(key);
      if (added) {
        for (const item of added) {
          result.push(item);
        }
      }
      return result;
    },
  };
};
