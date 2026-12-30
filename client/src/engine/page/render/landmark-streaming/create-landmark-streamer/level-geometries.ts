import type * as THREE from 'three';
import { releaseBuffer, viewMeshBuffer } from '../../../../shared/geometry/mesh-unpack.ts';
import type { BufferAttribute, BufferGeometry, TypedArray } from 'three';
import type { LandmarkEntry } from '../create-landmark-streamer.ts';

const createEmptyGeometry = (three: typeof THREE) => {
  const emptyGeometry = new three.BufferGeometry();
  for (const [attributeName, ArrayType, size] of [
    ['aP', Int16Array, 4],
    ['aN', Int8Array, 4],
    ['aK', Uint8Array, 4],
    ['aT', Int16Array, 2],
  ] as [string, Int16ArrayConstructor, number][]) {
    emptyGeometry.setAttribute(attributeName, new three.BufferAttribute(new ArrayType(3 * size), size));
  }
  emptyGeometry.setIndex(new three.BufferAttribute(new Uint16Array(3), 1));
  return emptyGeometry;
};

/** геометрии уровней памятника: 0 и 1 приходят вместе, 2 отдельно, 3 самый дальний */
export type LevelGeometries = ReturnType<typeof createLevelGeometries>;

export function createLevelGeometries({ three, uploadGeometry }: { three: typeof THREE; uploadGeometry: (geometry: BufferGeometry) => void }) {
  const emptyGeometry = createEmptyGeometry(three);
  const emptyByType: { [arrayType: string]: TypedArray } = {
    Int16Array: new Int16Array(),
    Int8Array: new Int8Array(),
    Uint8Array: new Uint8Array(),
    Uint16Array: new Uint16Array(),
    Uint32Array: new Uint32Array(),
  };
  const releaseAfterUpload = (attribute: BufferAttribute, onReleased?: () => void) => {
    attribute.onUpload(function (this: BufferAttribute) {
      const uploaded = this.array;
      this.array = emptyByType[uploaded.constructor.name];
      if (onReleased) {
        onReleased();
      } else {
        releaseBuffer(uploaded.buffer as ArrayBuffer);
      }
    });
    return attribute;
  };
  const makeGeometries = (entry: LandmarkEntry, counts: number[], buffer: ArrayBuffer) => {
    const [positions, normals, colors, uvs, ...indexLists] = viewMeshBuffer(counts, buffer);
    const attributes: { [name: string]: BufferAttribute } = {};
    let pendingUploads = 4;
    const releaseSource = () => {
      if (!--pendingUploads) {
        releaseBuffer(buffer);
      }
    };
    for (const [attributeName, column, size] of [
      ['aP', positions, 4],
      ['aN', normals, 4],
      ['aK', colors, 4],
      ['aT', uvs, 2],
    ] as [string, TypedArray, number][]) {
      attributes[attributeName] = releaseAfterUpload(new three.BufferAttribute(column, size), releaseSource);
    }
    return indexLists.map((indices) => {
      if (!indices.length) {
        return null;
      }
      const geometry = new three.BufferGeometry();
      for (const attributeName in attributes) {
        geometry.setAttribute(attributeName, attributes[attributeName]);
      }
      geometry.setIndex(releaseAfterUpload(new three.BufferAttribute(indices.slice(), 1)));
      geometry.boundingSphere = entry.boundingSphere;
      uploadGeometry(geometry);
      return geometry;
    });
  };
  const installLevel = (entry: LandmarkEntry, isDetailed: number, counts: number[], buffer: ArrayBuffer) => {
    const oldGeometries = isDetailed ? [entry.g[2]] : [entry.g[0], entry.g[1]];
    const made = makeGeometries(entry, counts, buffer);
    if (isDetailed) {
      entry.g[2] = made[0];
    } else {
      [entry.g[0], entry.g[1]] = made;
    }
    entry.mesh.geometry = entry.g.find((geometry, level: number) => geometry && level >= entry.level) || entry.g[3] || emptyGeometry;
    for (const geometry of oldGeometries) {
      if (geometry) {
        geometry.dispose();
      }
    }
  };
  const unloadLevel = (entry: LandmarkEntry, isDetailed: number) => {
    const oldGeometries = isDetailed ? [entry.g[2]] : [entry.g[0], entry.g[1]];
    if (isDetailed) {
      entry.g[2] = entry.none[1] ? null : undefined;
    } else {
      entry.g[0] = entry.g[1] = entry.none[0] ? null : undefined;
    }
    if (oldGeometries.includes(entry.mesh.geometry)) {
      entry.mesh.geometry = entry.g[3] || emptyGeometry;
    }
    for (const geometry of oldGeometries) {
      if (geometry) {
        geometry.dispose();
      }
    }
  };
  return { emptyGeometry, makeGeometries, installLevel, unloadLevel };
}
