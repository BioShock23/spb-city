import type { BuildingShape } from './describe-building.ts';
/** контур с разрезами там, где стену закрывает соседний дом, и признак закрытости каждого куска */
export function splitRingsByCover(building: BuildingShape) {
  const { hasCoverCheck, rings, edgeCover } = building;
  if (!hasCoverCheck) {
    return { splitRings: rings, coverFlags: null };
  }
  const coverFlags: boolean[][] = [];
  const splitRings = rings.map((ring, ringIndex) => {
    const points: number[] = [];
    const flags: boolean[] = [];
    edgeCover![ringIndex].forEach((spans, edge) => {
      const i = edge * 2;
      const j = (i + 2) % ring.length;
      for (const [from, , covered] of spans) {
        points.push(ring[i] + (ring[j] - ring[i]) * from, ring[i + 1] + (ring[j + 1] - ring[i + 1]) * from);
        flags.push(covered);
      }
    });
    coverFlags.push(flags);
    return points;
  });
  return { splitRings, coverFlags };
}
