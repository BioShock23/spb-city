import type * as THREE from 'three';
import { MERGED_MESH_PARAMS, viewMeshBuffer } from '../../shared/geometry/mesh-unpack.ts';
import type { BufferGeometry, TypedArray, Vector3 } from 'three';
import type { EngineMesh } from './draw-batching.ts';

/** Готовая неподвижная сетка от потока построения. */
export interface StaticMeshData {
  x: number;
  z: number;
  b: number[];
  counts: number[];
  buffer: ArrayBuffer;
}

/** Кладёт геометрию на карту в данную точку. */
export type PlaceMesh = (geometry: BufferGeometry, origin: Vector3) => EngineMesh;

export const addStaticMeshes = (three: typeof THREE, descriptors: StaticMeshData[], addMesh: PlaceMesh) =>
  descriptors.map(({ x, z, b: box, counts, buffer }) => {
    const [positions, normals, colors, uvs, indices] = viewMeshBuffer(counts, buffer);
    const geometry = new three.BufferGeometry();
    for (const [attributeName, column, size] of [
      ['aP', positions, 4],
      ['aN', normals, 4],
      ['aK', colors, 4],
      ['aT', uvs, 2],
    ] as [string, TypedArray, number][]) {
      geometry.setAttribute(attributeName, new three.BufferAttribute(column, size));
    }
    geometry.setIndex(new three.BufferAttribute(indices, 1));
    const mesh = addMesh(geometry, new three.Vector3(x, MERGED_MESH_PARAMS.originY, z));
    mesh.userData.on = true;
    mesh.userData.bounds = box;
    return mesh;
  });
