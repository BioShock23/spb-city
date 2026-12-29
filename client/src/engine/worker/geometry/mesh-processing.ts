/** рабочие таблицы затенения, их берут повторно между клетками */
export interface OcclusionScratch {
  voxelKeys?: Int32Array;
  voxelHighX?: Int16Array;
  voxelY?: Int16Array;
  voxelHighZ?: Int16Array;
  occlusionKeys?: Int32Array;
  occlusionValues?: Uint8Array;
}

type WeldValues = Int32Array | Uint32Array;


/** считает затенение вершин лучами по воксельной сетке */
export function bakeAmbientOcclusion(positions: ArrayLike<number>, normals: ArrayLike<number>, indices: ArrayLike<number>, tableBits = 22, cache: OcclusionScratch = {}) {
  const vertexCount = positions.length / 4;
  const occlusion = new Uint8Array(vertexCount * 4);
  const voxelSize = 0.75;
  const tableSize = 1 << tableBits;
  const keys = (cache.voxelKeys ||= new Int32Array(tableSize)).fill(-1);
  const highX = (cache.voxelHighX ||= new Int16Array(tableSize));
  const exactY = (cache.voxelY ||= new Int16Array(tableSize));
  const highZ = (cache.voxelHighZ ||= new Int16Array(tableSize));
  const hashVoxel = (x: number, y: number, z: number) => {
    const hash = (Math.imul(x, 73856093) ^ Math.imul(y, 19349663) ^ Math.imul(z, 83492791)) >>> 0;
    return (hash ^ (hash >>> 13)) & (tableSize - 1);
  };
  const packKey = (x: number, y: number, z: number) => ((x + 8192) * 16384 + (z + 8192)) & 2147483647;
  let filledCount = 0;
  const maxDistanceSquared = 30000000;
  const addVoxel = (x: number, y: number, z: number) => {
    if (filledCount > tableSize * 0.7) {
      return;
    }
    let slot = hashVoxel(x, y, z);
    const key = packKey(x, y, z);
    for (; keys[slot] >= 0;) {
      if (keys[slot] == key && exactY[slot] == y && highX[slot] == x >> 14 && highZ[slot] == z >> 14) {
        return;
      }
      slot = (slot + 1) & (tableSize - 1);
    }
    keys[slot] = key;
    exactY[slot] = y;
    highX[slot] = x >> 14;
    highZ[slot] = z >> 14;
    filledCount++;
  };
  const hasVoxel = (x: number, y: number, z: number) => {
    let slot = hashVoxel(x, y, z);
    const key = packKey(x, y, z);
    for (; keys[slot] >= 0;) {
      if (keys[slot] == key && exactY[slot] == y && highX[slot] == x >> 14 && highZ[slot] == z >> 14) {
        return 1;
      }
      slot = (slot + 1) & (tableSize - 1);
    }
    return 0;
  };
  for (let triangle = 0; triangle < indices.length; triangle += 3) {
    let cornerA = indices[triangle] * 4;
    let cornerB = indices[triangle + 1] * 4;
    let cornerC = indices[triangle + 2] * 4;
    if (
      positions[cornerA + 3] == 32 ||
      positions[cornerA + 3] == 10 ||
      positions[cornerA] * positions[cornerA] + positions[cornerA + 2] * positions[cornerA + 2] > maxDistanceSquared
    ) {
      continue;
    }
    const edgeLength = (from: number, to: number) => {
      const dx = positions[from] - positions[to];
      const dy = positions[from + 1] - positions[to + 1];
      const dz = positions[from + 2] - positions[to + 2];
      return Math.sqrt(dx * dx + dy * dy + dz * dz);
    };
    let ab = edgeLength(cornerA, cornerB);
    let bc = edgeLength(cornerB, cornerC);
    let ca = edgeLength(cornerC, cornerA);
    if (bc >= ab && bc >= ca) {
      const first = cornerA;
      cornerA = cornerB;
      cornerB = cornerC;
      cornerC = first;
      const firstEdge = ab;
      ab = bc;
      bc = ca;
      ca = firstEdge;
    } else if (ca >= ab && ca >= bc) {
      const first = cornerA;
      cornerA = cornerC;
      cornerC = cornerB;
      cornerB = first;
      const firstEdge = ab;
      ab = ca;
      ca = bc;
      bc = firstEdge;
    }
    if (ab < 0.12) {
      addVoxel(
        Math.floor(positions[cornerA] / voxelSize),
        Math.floor(positions[cornerA + 1] / voxelSize),
        Math.floor(positions[cornerA + 2] / voxelSize),
      );
      continue;
    }
    const halfPerimeter = (ab + bc + ca) / 2;
    const altitude = (2 * Math.sqrt(Math.max(0, halfPerimeter * (halfPerimeter - ab) * (halfPerimeter - bc) * (halfPerimeter - ca)))) / ab;
    const rowCount = Math.min(160, Math.ceil((altitude / voxelSize) * 1.1));
    for (let row = 0; row <= rowCount; row++) {
      const rowShare = rowCount ? row / rowCount : 0;
      const columnCount = Math.min(400, Math.ceil(((ab * (1 - rowShare)) / voxelSize) * 1.1));
      for (let column = 0; column <= columnCount; column++) {
        const columnShare = columnCount ? (column / columnCount) * (1 - rowShare) : 0;
        const restShare = 1 - rowShare - columnShare;
        addVoxel(
          Math.floor((positions[cornerA] * restShare + positions[cornerB] * columnShare + positions[cornerC] * rowShare) / voxelSize),
          Math.floor(
            (positions[cornerA + 1] * restShare + positions[cornerB + 1] * columnShare + positions[cornerC + 1] * rowShare) / voxelSize,
          ),
          Math.floor(
            (positions[cornerA + 2] * restShare + positions[cornerB + 2] * columnShare + positions[cornerC + 2] * rowShare) / voxelSize,
          ),
        );
      }
    }
  }
  const rays = [
    [0, 1],
    [1.05, 0.75],
    [1.05, 0.75],
    [1.05, 0.75],
    [1.05, 0.75],
    [1.05, 0.75],
  ];
  const distances = [1.1, 1.8, 2.7, 4, 6];
  const strengths = [1, 0.85, 0.65, 0.45, 0.25];
  const cacheSize = 1 << (tableBits - 1);
  const cacheKeys = (cache.occlusionKeys ||= new Int32Array(cacheSize)).fill(-1);
  const cacheValues = (cache.occlusionValues ||= new Uint8Array(cacheSize));
  const cacheStep = 0.4;
  for (let vertex = 0; vertex < vertexCount; vertex++) {
    const offset = vertex * 4;
    const x = positions[offset];
    const y = positions[offset + 1];
    const z = positions[offset + 2];
    if (
      x * x + z * z > maxDistanceSquared ||
      (x > -2600 && x < -2500 && z < -4450 && z > -4525) ||
      (x > 1040 && x < 1175 && z < -1785 && z > -1900) ||
      (x > -916 && x < -836 && z < -3490 && z > -3584)
    ) {
      continue;
    }
    const normalX = normals[offset] / 127;
    const normalY = normals[offset + 1] / 127;
    const normalZ = normals[offset + 2] / 127;
    const normalKey = Math.round(normalX * 2) * 25 + Math.round(normalY * 2) * 5 + Math.round(normalZ * 2);
    const cellX = Math.round(x / cacheStep);
    const cellY = Math.round(y / cacheStep);
    const cellZ = Math.round(z / cacheStep);
    const key =
      (Math.imul(cellX, 73856093) ^ Math.imul(cellY, 19349663) ^ Math.imul(cellZ, 83492791) ^ Math.imul(normalKey + 99, 2654435761)) >>> 1;
    const slot = (key ^ (key >>> 12)) & (cacheSize - 1);
    if (cacheKeys[slot] == key) {
      occlusion[offset] = cacheValues[slot];
      continue;
    }
    let tangentX: number;
    let tangentY: number;
    let tangentZ: number;
    if (Math.abs(normalY) > 0.8) {
      tangentX = 1;
      tangentY = 0;
      tangentZ = 0;
    } else {
      const flatLength = Math.sqrt(normalX * normalX + normalZ * normalZ) || 1;
      tangentX = normalZ / flatLength;
      tangentY = 0;
      tangentZ = -normalX / flatLength;
    }
    const bitangentX = normalY * tangentZ - normalZ * tangentY;
    const bitangentY = normalZ * tangentX - normalX * tangentZ;
    const bitangentZ = normalX * tangentY - normalY * tangentX;
    let occluded = 0;
    let totalWeight = 0;
    for (let ray = 0; ray < 6; ray++) {
      const angle = ray * 1.2566 + 0.3;
      const [tilt, weight] = rays[ray];
      const u = Math.cos(angle) * tilt * (ray ? 1 : 0);
      const v = Math.sin(angle) * tilt * (ray ? 1 : 0);
      let directionX = normalX + tangentX * u + bitangentX * v;
      let directionY = normalY + tangentY * u + bitangentY * v;
      let directionZ = normalZ + tangentZ * u + bitangentZ * v;
      const norm = Math.sqrt(directionX * directionX + directionY * directionY + directionZ * directionZ) || 1;
      directionX /= norm;
      directionY /= norm;
      directionZ /= norm;
      totalWeight += weight;
      let hit = 0;
      for (let step = 0; step < 5; step++) {
        const distance = distances[step];
        const sampleY = y + normalY * 0.45 + directionY * distance;
        if (sampleY < 0) {
          hit = Math.max(hit, strengths[step] * 0.55);
          break;
        }
        if (
          hasVoxel(
            Math.floor((x + normalX * 0.45 + directionX * distance) / voxelSize),
            Math.floor(sampleY / voxelSize),
            Math.floor((z + normalZ * 0.45 + directionZ * distance) / voxelSize),
          )
        ) {
          hit = strengths[step];
          break;
        }
      }
      occluded += hit * weight;
    }
    cacheKeys[slot] = key;
    occlusion[offset] = cacheValues[slot] = Math.min(255, (occluded / totalWeight) * 255);
  }
  return occlusion;
}

/** склеивает вершины по ячейкам и строит уровни детализации */
export const weldAndSimplify = (positions: ArrayLike<number>, normals: ArrayLike<number>, indices: ArrayLike<number>, groups: number[][], cellSizes: number[], scratch: Record<string, WeldValues | undefined> = {}) => {
  const vertexCount = positions.length / 4;
  const levels = groups.map((): Uint32Array[] => []);
  const reuseArray = <Values extends WeldValues>(key: string, ArrayType: new (size: number) => Values, size: number) =>
    (scratch[key] && scratch[key].length >= size ? scratch[key] : (scratch[key] = new ArrayType(size))) as Values;
  const tableSize = 1 << (vertexCount > 800000 ? 22 : vertexCount > 200000 ? 21 : 19);
  const table = reuseArray('H', Int32Array, tableSize).subarray(0, tableSize);
  const remap = reuseArray('R', Uint32Array, vertexCount);
  const cells = reuseArray('q', Int32Array, vertexCount * 3);
  const attributes = reuseArray('w', Int32Array, vertexCount);
  for (const cellSize of cellSizes) {
    table.fill(-1);
    for (let i = 0; i < vertexCount; i++) {
      const x = (cells[i * 3] = Math.round(positions[i * 4] / cellSize));
      const y = (cells[i * 3 + 1] = Math.round(positions[i * 4 + 1] / cellSize));
      const z = (cells[i * 3 + 2] = Math.round(positions[i * 4 + 2] / cellSize));
      const attribute = (attributes[i] =
        Math.round(positions[i * 4 + 3]) * 27 +
        (normals[i * 4] > 63 ? 2 : normals[i * 4] < -63 ? 1 : 0) * 9 +
        (normals[i * 4 + 1] > 63 ? 2 : normals[i * 4 + 1] < -63 ? 1 : 0) * 3 +
        (normals[i * 4 + 2] > 63 ? 2 : normals[i * 4 + 2] < -63 ? 1 : 0) +
        (cellSize < 1
          ? Math.round(
              (normals[i * 4] * positions[i * 4] + normals[i * 4 + 1] * positions[i * 4 + 1] + normals[i * 4 + 2] * positions[i * 4 + 2]) /
                5,
            ) * 1024
          : 0));
      let slot = (Math.imul(x, 73856093) ^ Math.imul(y, 19349663) ^ Math.imul(z, 83492791) ^ Math.imul(attribute, 2654435761)) >>> 0;
      for (slot = (slot ^ (slot >>> 15)) & (tableSize - 1); ; slot = (slot + 1) & (tableSize - 1)) {
        const other = table[slot];
        if (other < 0) {
          table[slot] = i;
          remap[i] = i;
          break;
        }
        if (cells[other * 3] == x && cells[other * 3 + 1] == y && cells[other * 3 + 2] == z && attributes[other] == attribute) {
          remap[i] = other;
          break;
        }
      }
    }
    const isSameCell = (first: number, second: number) =>
      cells[first * 3] == cells[second * 3] &&
      cells[first * 3 + 1] == cells[second * 3 + 1] &&
      cells[first * 3 + 2] == cells[second * 3 + 2];
    const distanceSquared = (first: number, second: number) => {
      const dx = positions[first * 4] - positions[second * 4];
      const dy = positions[first * 4 + 1] - positions[second * 4 + 1];
      const dz = positions[first * 4 + 2] - positions[second * 4 + 2];
      return dx * dx + dy * dy + dz * dz;
    };
    const isLargeTriangle = (cornerA: number, cornerB: number, cornerC: number) => {
      const ab = distanceSquared(cornerA, cornerB);
      const bc = distanceSquared(cornerB, cornerC);
      const ac = distanceSquared(cornerA, cornerC);
      return ab > 0.000001 && bc > 0.000001 && ac > 0.000001 && Math.max(ab, bc, ac) > 4;
    };
    groups.forEach(([start, count], group: number) => {
      const output = reuseArray('o', Uint32Array, count);
      let written = 0;
      for (let i = start; i < start + count; i += 3) {
        const cornerA = indices[i];
        const cornerB = indices[i + 1];
        const cornerC = indices[i + 2];
        if (
          (!isSameCell(cornerA, cornerB) && !isSameCell(cornerB, cornerC) && !isSameCell(cornerA, cornerC)) ||
          (cellSize < 1 && isLargeTriangle(remap[cornerA], remap[cornerB], remap[cornerC]))
        ) {
          output[written++] = remap[cornerA];
          output[written++] = remap[cornerB];
          output[written++] = remap[cornerC];
        }
      }
      levels[group].push(output.slice(0, written));
    });
  }
  return levels;
};

const resolvedPromise = Promise.resolve();

let resolveSimplifierReady: (value: unknown) => void;

const readyPromise = new Promise((resolve) => (resolveSimplifierReady = resolve));

/** раскладывает треугольники по клеткам с габаритами */
export function splitByCells(mesh: { positions: ArrayLike<number>; indices: ArrayLike<number> }) {
  const triangleCount = mesh.indices.length / 3;
  const cellSlots = new Map<number, number>();
  const counts: number[] = [];
  const positions = mesh.positions;
  const triangleCell = new Int32Array(triangleCount);
  for (let triangle = 0; triangle < triangleCount; triangle++) {
    const vertex = mesh.indices[triangle * 3] * 4;
    const cellX = Math.floor(positions[vertex] / 180);
    const cellZ = Math.floor(positions[vertex + 2] / 180);
    const key = cellX * 4096 + cellZ;
    let slot = cellSlots.get(key);
    if (slot === undefined) {
      cellSlots.set(key, (slot = counts.length));
      counts.push(0);
    }
    triangleCell[triangle] = slot;
    counts[slot] += 3;
  }
  const ranges: number[][] = [];
  let total = 0;
  for (const count of counts) {
    ranges.push([total, count]);
    total += count;
  }
  const indices = new Uint32Array(total);
  const cursors = ranges.map((range) => range[0]);
  for (let triangle = 0; triangle < triangleCount; triangle++) {
    const slot = triangleCell[triangle];
    indices[cursors[slot]++] = mesh.indices[triangle * 3];
    indices[cursors[slot]++] = mesh.indices[triangle * 3 + 1];
    indices[cursors[slot]++] = mesh.indices[triangle * 3 + 2];
  }
  const bounds = ranges.map(([start, count]) => {
    let minX = 1000000000;
    let minY = 1000000000;
    let minZ = 1000000000;
    let maxX = -1000000000;
    let maxY = -1000000000;
    let maxZ = -1000000000;
    for (let i = start; i < start + count; i++) {
      const vertex = indices[i] * 4;
      const x = positions[vertex];
      const y = positions[vertex + 1];
      const z = positions[vertex + 2];
      minX = Math.min(minX, x);
      maxX = Math.max(maxX, x);
      minY = Math.min(minY, y);
      maxY = Math.max(maxY, y);
      minZ = Math.min(minZ, z);
      maxZ = Math.max(maxZ, z);
    }
    return [minX, maxX, minY, maxY, minZ, maxZ];
  });
  return {
    indices,
    cells: ranges,
    b: bounds,
  };
}

export const makeHeightProfile = (profile: number[][]) => {
  const mix = (from: number, to: number, t: number) => from + (to - from) * t;
  return (t: number) => {
    if (!profile.length) {
      return 5 * Math.sin(Math.PI * Math.min(1, Math.max(0, t)));
    }
    if (t <= profile[0][0]) {
      return profile[0][1];
    }
    for (let i = 1; i < profile.length; i++) {
      if (t < profile[i][0]) {
        return mix(profile[i - 1][1], profile[i][1], (t - profile[i - 1][0]) / (profile[i][0] - profile[i - 1][0]));
      }
    }
    return profile.at(-1)![1];
  };
};
