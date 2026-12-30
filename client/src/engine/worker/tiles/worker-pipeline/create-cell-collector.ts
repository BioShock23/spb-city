import { MERGED_MESH_PARAMS, releaseBuffer } from '../../../shared/geometry/mesh-unpack.ts';
import { splitByCells, weldAndSimplify } from '../../geometry/mesh-processing.ts';

const clampInt16 = (amount: number) => (amount > 32767 ? 32767 : amount < -32767 ? -32767 : Math.round(amount));

/** сетка памятников в метрах, до упаковки */
export interface MeshViewSet {
  positions: Float32Array<ArrayBuffer>;
  normals: Int8Array<ArrayBuffer>;
  colors: Uint8Array<ArrayBuffer>;
  uvs: Float32Array<ArrayBuffer>;
  indices: Uint32Array<ArrayBuffer>;
  /** упрощённый вид для дали */
  farIndices?: Uint32Array<ArrayBuffer> | null;
}

/** кусок клетки в целых числах, со списком вершин на каждую детальность */
export interface PackedPart {
  positions: Int16Array<ArrayBuffer>;
  normals: Int8Array<ArrayBuffer>;
  colors: Uint8Array<ArrayBuffer>;
  uvs: Int16Array<ArrayBuffer>;
  indices: (Uint32Array<ArrayBuffer> | Uint16Array<ArrayBuffer>)[];
}

/** клетка сто восемьдесят на сто восемьдесят метров */
export interface CollectedCell {
  /** ключ клетки */
  y: number;
  indexCount: number;
  x: number;
  z: number;
  /** от и до по x, по высоте, по z */
  b: number[];
  /** подробный, средний и дальний вид */
  partsByLevel: PackedPart[][];
}

export type NearTest = (cell: CollectedCell, level: number) => boolean;

export type CellCollector = ReturnType<typeof createCellCollector>;

/** принимает меши и раскладывает по клеткам в упакованном виде */
export function createCellCollector(meshIndex: number) {
  const cells = new Map<number, CollectedCell>();
  const { unitSize: scale, originY: baseY } = MERGED_MESH_PARAMS;
  let remap = new Int32Array(1 << 18).fill(-1);
  const packPart = (mesh: MeshViewSet, cell: CollectedCell, indexSets: Uint32Array[]) => {
    const { positions, normals, colors, uvs } = mesh;
    const vertexCount = positions.length / 4;
    if (remap.length < vertexCount) {
      remap = new Int32Array((vertexCount * 1.5) | 0).fill(-1);
    }
    let indexCount = 0;
    for (const set of indexSets) {
      indexCount += set.length;
    }
    const sources = new Uint32Array(indexCount);
    const shifted = new Map<string, number>();
    const uvShifts: number[][] = [];
    let count = 0;
    const packedSets = indexSets.map((indices) => {
      const mapped = new Uint32Array(indices.length);
      for (let i = 0; i < indices.length; i += 3) {
        const first = indices[i];
        const isFarUv = Math.abs(uvs[first * 2]) > 300 || Math.abs(uvs[first * 2 + 1]) > 300 ? 1 : 0;
        for (let k = 0; k < 3; k++) {
          const vertex = indices[i + k];
          if (isFarUv || Math.abs(uvs[vertex * 2]) > 300 || Math.abs(uvs[vertex * 2 + 1]) > 300) {
            const shiftU = Math.round(uvs[first * 2] / 256) * 256;
            const shiftV = Math.round(uvs[first * 2 + 1] / 256) * 256;
            const key = vertex + '|' + shiftU + '|' + shiftV;
            let slot = shifted.get(key);
            if (slot === undefined) {
              shifted.set(key, (slot = count));
              uvShifts.push([count, shiftU, shiftV]);
              sources[count++] = vertex;
            }
            mapped[i + k] = slot;
            continue;
          }
          let slot = remap[vertex];
          if (slot < 0) {
            slot = remap[vertex] = count;
            sources[count++] = vertex;
          }
          mapped[i + k] = slot;
        }
      }
      if (count >= 65536) {
        return mapped;
      }
      const narrow = new Uint16Array(mapped);
      releaseBuffer(mapped.buffer);
      return narrow;
    });
    const packedPositions = new Int16Array(count * 4);
    const packedNormals = new Int8Array(count * 4);
    const packedColors = new Uint8Array(count * 4);
    const packedUvs = new Int16Array(count * 2);
    for (let i = 0; i < count; i++) {
      const source = sources[i] * 4;
      const target = i * 4;
      remap[sources[i]] = -1;
      packedPositions[target] = clampInt16((positions[source] - cell.x) / scale);
      packedPositions[target + 1] = clampInt16((positions[source + 1] - baseY) / scale);
      packedPositions[target + 2] = clampInt16((positions[source + 2] - cell.z) / scale);
      packedPositions[target + 3] = positions[source + 3];
      for (let k = 0; k < 4; k++) {
        packedNormals[target + k] = normals[source + k];
        packedColors[target + k] = colors[source + k];
      }
      packedUvs[i * 2] = clampInt16(uvs[sources[i] * 2] / scale);
      packedUvs[i * 2 + 1] = clampInt16(uvs[sources[i] * 2 + 1] / scale);
    }
    for (const [slot, shiftU, shiftV] of uvShifts) {
      packedUvs[slot * 2] = clampInt16((uvs[sources[slot] * 2] - shiftU) / scale);
      packedUvs[slot * 2 + 1] = clampInt16((uvs[sources[slot] * 2 + 1] - shiftV) / scale);
    }
    releaseBuffer(sources.buffer);
    return {
      positions: packedPositions,
      normals: packedNormals,
      colors: packedColors,
      uvs: packedUvs,
      indices: packedSets,
    };
  };
  return {
    cells,
    distanceClass: meshIndex,
    near: null as NearTest | null,
    wantedCells: null as Set<number> | null,
    addMesh(mesh: MeshViewSet) {
      const wanted = this.wantedCells;
      if (wanted) {
        const { positions, indices } = mesh;
        let kept = 0;
        for (let i = 0; i < indices.length; i += 3) {
          const vertex = indices[i] * 4;
          if (wanted.has(Math.floor(positions[vertex] / 180) * 4096 + Math.floor(positions[vertex + 2] / 180))) {
            indices[kept] = indices[i];
            indices[kept + 1] = indices[i + 1];
            indices[kept + 2] = indices[i + 2];
            kept += 3;
          }
        }
        mesh.indices = indices.subarray(0, kept);
      }
      if (!mesh.indices.length) {
        return;
      }
      const { indices: sortedIndices, cells: ranges, b: bounds } = splitByCells(mesh);
      const levels = weldAndSimplify(
        mesh.positions,
        mesh.normals,
        sortedIndices,
        ranges,
        MERGED_MESH_PARAMS.simplifyTolerances.slice(0, 2),
        cellCollectorScratch,
      );
      const cellAt = (vertex: number) => {
        const offset = vertex * 4;
        const cellX = Math.floor(mesh.positions[offset] / 180);
        const cellZ = Math.floor(mesh.positions[offset + 2] / 180);
        const key = cellX * 4096 + cellZ;
        let cell = cells.get(key);
        if (!cell) {
          cells.set(
            key,
            (cell = {
              y: key,
              indexCount: 0,
              x: (cellX + 0.5) * 180,
              z: (cellZ + 0.5) * 180,
              b: [1000000000, -1000000000, 1000000000, -1000000000, 1000000000, -1000000000],
              partsByLevel: [[], [], []],
            }),
          );
        }
        return cell;
      };
      ranges.forEach(([start, count], group) => {
        const cell = cellAt(sortedIndices[start]);
        for (let axis = 0; axis < 6; axis += 2) {
          cell.b[axis] = Math.min(cell.b[axis], bounds[group][axis]);
          cell.b[axis + 1] = Math.max(cell.b[axis + 1], bounds[group][axis + 1]);
        }
        if (!wanted) {
          cell.indexCount += count;
        }
        const wantedLevels = wanted || !this.near ? [1, 1] : [0, 1].map((level) => this.near!(cell, level));
        if (wantedLevels[0]) {
          cell.partsByLevel[0].push(packPart(mesh, cell, [sortedIndices.subarray(start, start + count), levels[group][0]]));
        }
        if (wantedLevels[1] && levels[group][1].length) {
          cell.partsByLevel[1].push(packPart(mesh, cell, [levels[group][1]]));
        }
      });
      if (!wanted && mesh.farIndices && mesh.farIndices.length) {
        const extraCells = splitByCells({
          positions: mesh.positions,
          indices: mesh.farIndices,
        });
        extraCells.cells.forEach(([start, count]) => {
          const cell = cellAt(extraCells.indices[start]);
          cell.partsByLevel[2].push(packPart(mesh, cell, [extraCells.indices.subarray(start, start + count)]));
        });
      }
      releaseBuffer(sortedIndices.buffer);
      for (const level of levels) {
        for (const indices of level) {
          releaseBuffer(indices.buffer);
        }
      }
    },
  };
}

const cellCollectorScratch = {};
