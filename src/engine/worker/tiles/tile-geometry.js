import { vectorLength } from '../../shared/math/vector-length.js';
import { releaseBuffer } from '../../shared/geometry/mesh-unpack.js';
import { workerCityState } from './worker-city.js';
import { PooledArray } from './grid-index.js';

export const tileGeometryState = {
  obstacleCells: undefined,
};

export const POSITION_SCALE = 20;

/** построитель меша тайла в целочисленных массивах */
export const TileMeshBuilder = class TileMeshBuilder {
  constructor() {
    Object.assign(this, TileMeshBuilder.free.pop() || TileMeshBuilder.make(16384));
    this.I = new PooledArray(Uint32Array, 16384);
    this.n = 0;
  }
  static free = [];
  static make(capacity) {
    return {
      c: capacity,
      P: new Int16Array(capacity * 4),
      N: new Int8Array(capacity * 4),
      K: new Uint8Array(capacity * 4),
      T: new Int16Array(capacity * 2),
    };
  }
  grow() {
    const bigger = TileMeshBuilder.make(this.c * 2);
    for (const field of 'PNKT') {
      bigger[field].set(this[field]);
      releaseBuffer(this[field].buffer);
    }
    Object.assign(this, bigger);
  }
  v(x, y, z, material, nx, ny, nz, r, g, b, u = 0, v = 0, alpha = 255) {
    if (this.n == this.c) {
      this.grow();
    }
    const offset = this.n * 4;
    const { P: positions, N: normals, K: colors, T: uvs } = this;
    positions[offset] = Math.round(x * POSITION_SCALE);
    positions[offset + 1] = Math.round(y * POSITION_SCALE);
    positions[offset + 2] = Math.round(z * POSITION_SCALE);
    positions[offset + 3] = material;
    normals[offset] = nx * 127;
    normals[offset + 1] = ny * 127;
    normals[offset + 2] = nz * 127;
    normals[offset + 3] = 0;
    colors[offset] = r;
    colors[offset + 1] = g;
    colors[offset + 2] = b;
    colors[offset + 3] = alpha;
    uvs[offset / 2] = Math.max(-32767, Math.min(32767, u * POSITION_SCALE));
    uvs[offset / 2 + 1] = Math.max(-32767, Math.min(32767, v * POSITION_SCALE));
    return this.n++;
  }
  join(other) {
    for (; this.c < this.n + other.n;) {
      this.grow();
    }
    const base = this.n;
    for (const field of 'PNKT') {
      this[field].set(other[field].subarray(0, other.n * (field == 'T' ? 2 : 4)), base * (field == 'T' ? 2 : 4));
    }
    this.n += other.n;
    this.put(other.I.a, other.I.n, base);
    other.I.n = 0;
    other.out();
    return this;
  }
  put(source, count, base) {
    const indices = this.I;
    for (; indices.n + count > indices.a.length;) {
      indices.need(count);
    }
    const target = indices.a;
    let cursor = indices.n;
    for (let i = 0; i < count; i++) {
      target[cursor++] = source[i] + base;
    }
    indices.n = cursor;
  }
  add(part) {
    const base = this.n;
    const count = part.p.length / 4;
    for (; this.c < base + count;) {
      this.grow();
    }
    this.P.set(part.p, base * 4);
    this.N.set(part.n, base * 4);
    this.K.set(part.k, base * 4);
    this.T.set(part.t, base * 2);
    this.n += count;
    this.put(part.i, part.i.length, base);
  }
  quad(cornerA, cornerB, cornerC, cornerD) {
    this.I.t(cornerA, cornerB, cornerC);
    this.I.t(cornerA, cornerC, cornerD);
  }
  out(transfers) {
    const count = this.n;
    const { c: capacity, P: positions, N: normals, K: colors, T: uvs } = this;
    const isReusable = capacity < 1 << 17 && TileMeshBuilder.free.length < 10;
    const release = () => {
      this.I.done();
      if (isReusable) {
        TileMeshBuilder.free.push({
          c: capacity,
          P: positions,
          N: normals,
          K: colors,
          T: uvs,
        });
      } else {
        for (const array of [positions, normals, colors, uvs]) {
          releaseBuffer(array.buffer);
        }
      }
    };
    if (!this.I.length) {
      release();
      return null;
    }
    const result = {
      p: positions.slice(0, count * 4),
      n: normals.slice(0, count * 4),
      k: colors.slice(0, count * 4),
      t: uvs.slice(0, count * 2),
      i: this.n > 65535 ? this.I.a.slice(0, this.I.n) : new Uint16Array(this.I.a.subarray(0, this.I.n)),
    };
    release();
    transfers.push(result.p.buffer, result.n.buffer, result.k.buffer, result.t.buffer, result.i.buffer);
    return result;
  }
};

/** построитель тайла с двумя слоями, поделённый на части */
export class SubTileMeshBuilder extends TileMeshBuilder {
  fn(draw) {
    this.J ??= new PooledArray(Uint32Array, 4096);
    const main = this.I;
    this.I = this.J;
    draw();
    this.J = this.I;
    this.I = main;
  }
  out(transfers) {
    const mainCount = this.I.n;
    if (this.J) {
      this.put(this.J.a, this.J.n, 0);
      this.J.done();
      this.J = null;
    }
    const result = super.out(transfers);
    if (result) {
      result.b = mainCount;
      this.split(result, mainCount);
      transfers.push(result.bl.buffer);
    }
    return result;
  }
  split(result, mainCount) {
    const indices = result.i;
    const positions = result.p;
    const indexCount = indices.length;
    const triangleTile = new Uint8Array(indexCount / 3);
    const starts = new Uint32Array(34);
    const quarterOf = (coordinate) => Math.max(0, Math.min(3, ((coordinate / 100 + 250) / 125) | 0));
    let highest = 0;
    for (let i = 0; i < indexCount; i += 3) {
      const vertex = indices[i] * 4;
      const tile = quarterOf(positions[vertex + 2]) * 4 + quarterOf(positions[vertex]);
      triangleTile[i / 3] = tile;
      starts[(i < mainCount ? 0 : 17) + tile + 1] += 3;
      highest = Math.max(highest, positions[vertex + 1]);
    }
    starts[17] = mainCount;
    for (let i = 1; i < 34; i++) {
      if (i != 17) {
        starts[i] += starts[i - 1];
      }
    }
    const cursors = starts.slice();
    const sorted = new indices.constructor(indexCount);
    for (let i = 0; i < indexCount; i += 3) {
      const bucket = (i < mainCount ? 0 : 17) + triangleTile[i / 3];
      const cursor = cursors[bucket];
      sorted[cursor] = indices[i];
      sorted[cursor + 1] = indices[i + 1];
      sorted[cursor + 2] = indices[i + 2];
      cursors[bucket] = cursor + 3;
    }
    indices.set(sorted);
    releaseBuffer(sorted.buffer);
    result.bl = starts;
    result.top = highest / 100;
  }
  v(x, y, z, material, nx, ny, nz, r, g, b, u = 0, v = 0, alpha = 255) {
    const index = super.v(0, 0, 0, material, nx, ny, nz, r, g, b, 0, 0, alpha);
    const { P: positions, T: uvs } = this;
    positions[index * 4] = Math.round((x - 250) * 100);
    positions[index * 4 + 1] = Math.round(y * 100);
    positions[index * 4 + 2] = Math.round((z + 250) * 100);
    uvs[index * 2] = Math.max(-32767, Math.min(32767, u * 100));
    uvs[index * 2 + 1] = Math.max(-32767, Math.min(32767, v * 100));
    return index;
  }
}

export const buildingRings = (building) => {
  const buildings = workerCityState.workerCity.B;
  const rings = [];
  for (let ring = buildings.r0[building]; ring < buildings.r0[building + 1]; ring++) {
    const points = [];
    for (let i = buildings.ring[ring]; i < buildings.ring[ring + 1]; i++) {
      points.push(buildings.px[i], buildings.py[i]);
    }
    rings.push(points);
  }
  return rings;
};

export const roadSegmentsAt = (key, unusedX, unusedY) => {
  const segments = [];
  for (const road of workerCityState.roadsByTileWorkerCity.get(key) || []) {
    if (!(road.c > 5)) {
      for (let i = 0; i < road.p.length - 2; i += 2) {
        segments.push(road.p[i], road.p[i + 1], road.p[i + 2], road.p[i + 3], road.w / 2, road.c);
      }
    }
  }
  return segments;
};

export const nearestRoad = (segments, x, y, maxDistance) => {
  let best = maxDistance;
  let bestKind = -1;
  for (let i = 0; i < segments.length; i += 6) {
    const ax = segments[i];
    const ay = segments[i + 1];
    const dx = segments[i + 2] - ax;
    const dy = segments[i + 3] - ay;
    let t = ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy + 0.000001);
    t = t < 0 ? 0 : t > 1 ? 1 : t;
    const distance = vectorLength(ax + dx * t - x, ay + dy * t - y) - segments[i + 4];
    if (distance < best) {
      best = distance;
      bestKind = segments[i + 5];
    }
  }
  return bestKind < 0 ? null : [best, bestKind];
};
