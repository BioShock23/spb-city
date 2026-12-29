// @ts-nocheck
/** контур с разрезами там, где стену закрывает соседний дом, и признак закрытости каждого куска */
export function splitRingsByCover(building) {
  const { hasCoverCheck, rings, edgeCover } = building;
  if (!hasCoverCheck) {
    return { splitRings: rings, coverFlags: null };
  }
  const coverFlags = [];
  const splitRings = rings.map((ring, ringIndex: number) => {
    const points = [];
    const flags = [];
    edgeCover[ringIndex].forEach((spans, edge: number) => {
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
