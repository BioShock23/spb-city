import type * as THREE from 'three';
import { MERGED_MESH_PARAMS, releaseBuffer, viewMeshBuffer } from '../../../shared/geometry/mesh-unpack.ts';
import { vectorLength } from '../../../shared/math/vector-length.ts';
import type { BufferAttribute, BufferGeometry, Matrix4, TypedArray, Vector3 } from 'three';
import type { EngineMesh } from '../draw-batching.ts';
import type { GeometryGroup } from '../draw-batching/batch-state.ts';
import type { HorizonOcclusion } from '../occlusion.ts';
import type { LandmarkEntry, PackedMesh } from './create-landmark-streamer.ts';
import type { Player } from '../../player/placement.ts';
import type { GeneratorQueue } from '../../boot/frame-scheduler.ts';
import type { MeshViews } from '../../../shared/geometry/mesh-unpack.ts';

const MERGE_CELL = 4860;

const MESH_UNIT_SCALE = 8;

/** склеивает грубые памятники в общие сетки с отсечением */
interface LandmarkMergerParts {
  three: typeof THREE;
  add: (geometry: BufferGeometry, origin: Vector3, matrix: Matrix4) => EngineMesh;
  getOcclusion: () => HorizonOcclusion | null;
  player: Player;
  buildQueue: GeneratorQueue;
  /** слабая ли машина: прятать мелочь раньше */
  lean?: () => boolean | number;
}

/** Дальний вид одного памятника, который войдёт в общую сетку. */
export interface PackItem {
  entry: LandmarkEntry;
  packedMesh: PackedMesh;
  x: number;
  z: number;
}

/** Кусок общей сетки: сдвиг от середины клетки и место в общем списке вершин. */
interface MergedPart {
  entry: LandmarkEntry;
  arrays: MeshViews | null;
  dx: number;
  dz: number;
  a: number;
  b: number;
  mortonCode: number;
}

export type LandmarkMerger = ReturnType<typeof createLandmarkMerger>;

export function createLandmarkMerger({ three, add: addMesh, getOcclusion, player, buildQueue: jobQueue, lean: isLean = () => 0 }: LandmarkMergerParts) {
  const placeholder = new three.BufferGeometry();
  const emptyArrays = {
    int16: new Int16Array(),
    b: new Int8Array(),
    uint8: new Uint8Array(),
    x: new Uint16Array(),
  };
  placeholder.setAttribute('aP', new three.BufferAttribute(new Int16Array(4), 4));
  placeholder.setIndex(new three.BufferAttribute(new Uint16Array(0), 1));
  placeholder.setDrawRange(0, 0);
  const releaseAfterUpload = (attribute: BufferAttribute, empty: TypedArray) => {
    attribute.onUpload(function (this: BufferAttribute) {
      const uploaded = this.array;
      this.array = empty;
      releaseBuffer(uploaded.buffer as ArrayBuffer);
    });
    return attribute;
  };
  const mortonCode = (x: number, y: number) => {
    let code = 0;
    for (let bit = 0; bit < 5; bit++) {
      code |= (((x >> bit) & 1) << (2 * bit)) | (((y >> bit) & 1) << (2 * bit + 1));
    }
    return code;
  };
  const partVisibility = (
    entry: LandmarkEntry,
    passKind: string,
    planes: Float64Array,
    isOccluded: HorizonOcclusion['isBoxHidden'] | null,
    spheres: Float64Array,
    offset: number,
  ) => {
    if (!entry.on) {
      return 0;
    }
    const x = spheres[offset];
    const y = spheres[offset + 1];
    const z = spheres[offset + 2];
    const radius = spheres[offset + 3];
    for (let p = 0; p < 24; p += 4) {
      if (planes[p] * x + planes[p + 1] * y + planes[p + 2] * z + planes[p + 3] < -radius) {
        return entry.mesh.geometry === placeholder ? 1 : 0;
      }
    }
    const userData = entry.mesh.userData;
    if (userData.isHidden || entry.mesh.geometry !== placeholder) {
      return 0;
    }
    if (passKind == 'd') {
      return 2;
    }
    const dx = x - player.x;
    const dy = y - player.eyeHeight;
    const dz = z + player.y;
    if (radius * radius < (isLean() ? 0.0006 : 8.1e-7) * (dx * dx + dy * dy + dz * dz)) {
      return 1;
    }
    const box = userData.bounds!;
    return isOccluded && isOccluded(box[0], -box[5], box[1], -box[4], box[3] + 1) ? 1 : 2;
  };
  const buildBatch = function* (cellX: number, cellZ: number, parts: MergedPart[], vertexTotal: number, indexTotal: number) {
    const positions = new Int16Array(vertexTotal * 4);
    const normals = new Int8Array(vertexTotal * 4);
    const colors = new Uint8Array(vertexTotal * 4);
    const uvs = new Int16Array(vertexTotal * 2);
    const indices = new Uint16Array(indexTotal);
    let baseVertex = 0;
    let indexCursor = 0;
    for (const part of parts) {
      const [partPositions, partNormals, partColors, partUvs, partIndices] = part.arrays!;
      const partVertices = partPositions.length / 4;
      for (let i = 0; i < partVertices * 4; i += 4) {
        const target = baseVertex * 4 + i;
        const x = Math.round(partPositions[i] + part.dx);
        const y = partPositions[i + 1];
        const z = Math.round(partPositions[i + 2] + part.dz);
        positions[target] = x >> 3;
        positions[target + 1] = y >> 3;
        positions[target + 2] = z >> 3;
        positions[target + 3] = (partPositions[i + 3] & 63) | ((x & 7) << 6) | ((y & 7) << 9) | ((z & 7) << 12);
      }
      normals.set(partNormals, baseVertex * 4);
      colors.set(partColors, baseVertex * 4);
      uvs.set(partUvs, baseVertex * 2);
      part.a = indexCursor;
      for (let k = 0; k < partIndices.length; k++) {
        indices[indexCursor++] = partIndices[k] + baseVertex;
      }
      part.b = indexCursor;
      baseVertex += partVertices;
      part.arrays = null;
      releaseBuffer(partPositions.buffer as ArrayBuffer);
      yield;
    }
    const geometry = new three.BufferGeometry();
    geometry.setAttribute('aP', releaseAfterUpload(new three.BufferAttribute(positions, 4), emptyArrays.int16));
    geometry.setAttribute('aN', releaseAfterUpload(new three.BufferAttribute(normals, 4), emptyArrays.b));
    geometry.setAttribute('aK', releaseAfterUpload(new three.BufferAttribute(colors, 4), emptyArrays.uint8));
    geometry.setAttribute('aT', releaseAfterUpload(new three.BufferAttribute(uvs, 2), emptyArrays.int16));
    const indexAttribute = new three.BufferAttribute(indices, 1);
    geometry.setIndex(indexAttribute);
    const spheres = new Float64Array(parts.length * 4);
    let batchRadius = 0;
    parts.forEach((part, i: number) => {
      const { center, radius } = part.entry.boundingSphere;
      spheres[i * 4] = center.x;
      spheres[i * 4 + 1] = center.y;
      spheres[i * 4 + 2] = center.z;
      spheres[i * 4 + 3] = radius;
      batchRadius = Math.max(batchRadius, vectorLength(center.x - cellX, center.y - MERGED_MESH_PARAMS.originY, center.z - cellZ) + radius);
    });
    const mesh = addMesh(
      geometry,
      new three.Vector3(cellX, MERGED_MESH_PARAMS.originY, cellZ),
      new three.Matrix4().makeScale(MESH_UNIT_SCALE, MESH_UNIT_SCALE, MESH_UNIT_SCALE),
    );
    const userData = mesh.userData;
    const groupPool: GeometryGroup[] = [];
    const groups = geometry.groups;
    for (const part of parts) {
      part.entry.isMerged = 1;
    }
    userData.isMergedBatch = 1;
    userData.z = 1500;
    userData.on = true;
    userData.cut = (passKind: string, camera: number, planes: Float64Array) => {
      const occlusion = getOcclusion();
      const isOccluded = occlusion && passKind != 'd' ? occlusion.isBoxHidden : null;
      let groupCount = 0;
      let run: GeometryGroup | null = null;
      let gap = 0;
      for (let p = 0; p < 24; p += 4) {
        if (planes[p] * cellX + planes[p + 1] * MERGED_MESH_PARAMS.originY + planes[p + 2] * cellZ + planes[p + 3] < -batchRadius) {
          return false;
        }
      }
      for (let i = 0; i < parts.length; i++) {
        const part = parts[i];
        const visibility = partVisibility(part.entry, passKind, planes, isOccluded, spheres, i * 4);
        if (visibility < 2) {
          gap = visibility ? gap + part.b - part.a : 1000000000;
          continue;
        }
        if (run && gap < 900) {
          run.count = part.b - run.start;
        } else {
          run = groups[groupCount] =
            groupPool[groupCount] ||
            (groupPool[groupCount] = {
              start: 0,
              count: 0,
              materialIndex: 0,
            });
          groupCount++;
          run.start = part.a;
          run.count = part.b - part.a;
        }
        gap = 0;
      }
      groups.length = groupCount;
      return groupCount > 0;
    };
    return mesh;
  };
  return {
    placeholderGeometry: placeholder,
    pack(items: PackItem[], onRejected: (entry: LandmarkEntry) => void) {
      jobQueue.put(
        (function* () {
          const cells = new Map<string, [cellX: number, cellZ: number, parts: MergedPart[]]>();
          for (const { entry, packedMesh, x, z } of items) {
            yield;
            const cellX = (Math.floor(x / MERGE_CELL) + 0.5) * MERGE_CELL;
            const cellZ = (Math.floor(z / MERGE_CELL) + 0.5) * MERGE_CELL;
            const views = viewMeshBuffer(packedMesh.meshCounts, packedMesh.b);
            const offsetX = (x - cellX) / MERGED_MESH_PARAMS.unitSize;
            const offsetZ = (z - cellZ) / MERGED_MESH_PARAMS.unitSize;
            const positions = views[0];
            let fits = views[0].length / 4 < 65536;
            for (let i = 0; fits && i < positions.length; i += 4) {
              if (Math.abs(positions[i] + offsetX) > 262000 || Math.abs(positions[i + 2] + offsetZ) > 262000) {
                fits = false;
              }
            }
            if (!fits) {
              onRejected(entry);
              continue;
            }
            const key = cellX + '|' + cellZ;
            let cell = cells.get(key);
            if (!cell) {
              cells.set(key, (cell = [cellX, cellZ, []]));
            }
            cell[2].push({
              entry,
              arrays: views,
              dx: offsetX,
              dz: offsetZ,
              a: 0,
              b: 0,
              mortonCode: mortonCode(Math.floor((x - cellX + MERGE_CELL / 2) / 180), Math.floor((z - cellZ + MERGE_CELL / 2) / 180)),
            });
          }
          for (const [cellX, cellZ, parts] of cells.values()) {
            parts.sort((a, b) => a.mortonCode - b.mortonCode);
            let batch: MergedPart[] = [];
            let batchVertices = 0;
            let batchIndices = 0;
            for (const part of parts) {
              const vertices = part.arrays![0].length / 4;
              if (batchVertices + vertices > 65535) {
                jobQueue.put(buildBatch(cellX, cellZ, batch, batchVertices, batchIndices));
                batch = [];
                batchVertices = batchIndices = 0;
              }
              batch.push(part);
              batchVertices += vertices;
              batchIndices += part.arrays![4].length;
            }
            if (batch.length) {
              jobQueue.put(buildBatch(cellX, cellZ, batch, batchVertices, batchIndices));
            }
          }
        })(),
      );
    },
  };
}
