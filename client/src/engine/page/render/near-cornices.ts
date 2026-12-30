import { DynamicDrawUsage, InstancedBufferAttribute } from 'three';
import { vectorLength } from '../../shared/math/vector-length.ts';
import type { BufferAttribute } from 'three';
import type { EngineMesh } from './draw-batching.ts';

const CORNICE_ATTRIBUTES = ['aE', 'aY', 'aC', 'aF'];

export type CorniceArray = Int16Array | Uint8Array;

/** Карнизы одного квартала: в видеокарте лежат только те, что рядом с игроком. */
export interface NearCornices {
  mesh: EngineMesh;
  sourceArrays: CorniceArray[];
  nearArrays: CorniceArray[] | null;
  segmentCount: number;
  x: number;
  y: number;
  z: number;
  r: number;
}

export const createNearCornices = (mesh: EngineMesh, sourceArrays: CorniceArray[]): NearCornices => {
  mesh.geometry.instanceCount = 0;
  for (const attribute of CORNICE_ATTRIBUTES) {
    (mesh.geometry.attributes[attribute] as BufferAttribute).onUploadCallback = () => {};
  }
  return {
    mesh,
    sourceArrays,
    nearArrays: null,
    segmentCount: sourceArrays[0].length / 4,
    x: 1000000000,
    y: 0,
    z: 0,
    r: 0,
  };
};

const resizeCorniceBuffers = (cornices: NearCornices, shouldAllocate: number) => {
  const geometry = cornices.mesh.geometry;
  const index = geometry.index;
  geometry.index = null;
  geometry.dispose();
  geometry.index = index;
  cornices.nearArrays = shouldAllocate
    ? CORNICE_ATTRIBUTES.map((attribute, i) => {
        const buffer = new InstancedBufferAttribute(new (cornices.sourceArrays[i].constructor as Int16ArrayConstructor)(cornices.segmentCount * 4), 4).setUsage(
          DynamicDrawUsage,
        );
        geometry.setAttribute(attribute, buffer);
        return buffer.array as CorniceArray;
      })
    : null;
};

/** отбирает отрезки карнизов вокруг камеры */
export function updateNearCornices(cornices: NearCornices, localX: number, localY: number, camHeight: number, radius: number) {
  if (vectorLength(localX - cornices.x, localY - cornices.y, camHeight - cornices.z) < (camHeight > 8 ? 24 : 8) && cornices.r == radius) {
    return;
  }
  cornices.x = localX;
  cornices.y = localY;
  cornices.z = camHeight;
  cornices.r = radius;
  const sources = cornices.sourceArrays;
  const segments = sources[0];
  const codes = sources[2];
  const flags = sources[3];
  const reachSq =
    vectorLength(Math.max(0, Math.abs(localX - 250) - 410), Math.max(0, Math.abs(localY + 250) - 410)) > radius
      ? 0
      : (radius * radius - camHeight * camHeight) * 400;
  localX *= 20;
  localY *= 20;
  let count = 0;
  if (reachSq > 0) {
    for (let i = 0; i < cornices.segmentCount; i++) {
      const offset = i * 4;
      const startX = segments[offset];
      const startY = segments[offset + 1];
      const dx = segments[offset + 2] - startX;
      const dy = segments[offset + 3] - startY;
      const t = Math.max(0, Math.min(1, ((localX - startX) * dx + (localY - startY) * dy) / (dx * dx + dy * dy || 1)));
      const offX = startX + dx * t - localX;
      const offY = startY + dy * t - localY;
      const kind = codes[offset + 3];
      if (offX * offX + offY * offY > reachSq || flags[offset] > 127 || (kind != 0 && kind != 1 && kind != 6)) {
        continue;
      }
      if (!cornices.nearArrays) {
        resizeCorniceBuffers(cornices, 1);
      }
      const buffers = cornices.nearArrays!;
      for (let a = 0; a < 4; a++) {
        const source = sources[a];
        const buffer = buffers[a];
        for (let c = 0; c < 4; c++) {
          buffer[count * 4 + c] = source[offset + c];
        }
      }
      count++;
    }
  }
  const geometry = cornices.mesh.geometry;
  geometry.instanceCount = count;
  cornices.mesh.userData.on = count > 0;
  if (!count) {
    if (cornices.nearArrays) {
      resizeCorniceBuffers(cornices, 0);
    }
  } else {
    for (const attributeName of CORNICE_ATTRIBUTES) {
      const attribute = geometry.attributes[attributeName] as BufferAttribute;
      attribute.clearUpdateRanges();
      attribute.addUpdateRange(0, count * 4);
      attribute.needsUpdate = true;
    }
  }
}
