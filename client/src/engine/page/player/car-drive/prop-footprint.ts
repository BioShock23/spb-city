import { clamp } from '../../../shared/math/scalar.ts';
import type { CarGame } from '../car-drive.ts';
import type { BufferGeometry } from 'three';

const LOWEST_CUT = 0.35;
const HIGHEST_CUT = 1.5;

export type Footprint = [x: number, z: number, halfWidth: number, halfLength: number];

/** прямоугольник [x, z, полуширина, полудлина], который модель занимает на высоте бампера, или null */
export function measureFootprint(positions: ArrayLike<number>, meshIndices: ArrayLike<number>): Footprint | null {
  const bounds = [1000000000, 1000000000, -1000000000, -1000000000];
  for (let faceStart = 0; faceStart < meshIndices.length; faceStart += 3) {
    for (let edge = 0; edge < 3; edge++) {
      const a = meshIndices[faceStart + edge] * 3;
      const b = meshIndices[faceStart + ((edge + 1) % 3)] * 3;
      const ya = positions[a + 1];
      const yb = positions[b + 1];
      if (!(Math.max(ya, yb) < LOWEST_CUT || Math.min(ya, yb) > HIGHEST_CUT)) {
        for (const level of [LOWEST_CUT, HIGHEST_CUT, clamp(ya, LOWEST_CUT, HIGHEST_CUT), clamp(yb, LOWEST_CUT, HIGHEST_CUT)]) {
          const cutT = Math.abs(yb - ya) < 0.000001 ? 0 : (level - ya) / (yb - ya);
          if (!(cutT < 0 || cutT > 1)) {
            for (const t of Math.abs(yb - ya) < 0.000001 ? [0, 1] : [cutT]) {
              const x = positions[a] + (positions[b] - positions[a]) * t;
              const z = positions[a + 2] + (positions[b + 2] - positions[a + 2]) * t;
              bounds[0] = Math.min(bounds[0], x);
              bounds[1] = Math.min(bounds[1], z);
              bounds[2] = Math.max(bounds[2], x);
              bounds[3] = Math.max(bounds[3], z);
            }
          }
        }
      }
    }
  }
  return bounds[2] < bounds[0]
    ? null
    : [(bounds[0] + bounds[2]) / 2, (bounds[1] + bounds[3]) / 2, (bounds[2] - bounds[0]) / 2, (bounds[3] - bounds[1]) / 2];
}

export function createPropFootprints(game: CarGame) {
  const footprintCache = new Map<string, Footprint | null>();
  return (propKind: string) => {
    let footprint = footprintCache.get(propKind);
    if (footprint !== undefined) {
      return footprint;
    }
    const prop = game.propGeometries[propKind] as BufferGeometry & { geometry: BufferGeometry };
    const positionAttribute = prop && (prop.attributes || prop.geometry.attributes).position;
    footprint = positionAttribute ? measureFootprint(positionAttribute.array, (prop.index || prop.geometry.index!).array) : null;
    footprintCache.set(propKind, footprint);
    return footprint;
  };
}
