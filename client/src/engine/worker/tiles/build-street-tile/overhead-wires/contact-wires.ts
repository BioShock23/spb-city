import { vectorLength } from '../../../../shared/math/vector-length.ts';
import { isOnBridgeApproach } from '../../../landmarks/nevsky-bridge.ts';
import { workerCityState } from '../../worker-city.ts';
import type { WireParts } from '../overhead-wires.ts';

/** растягивает свободные концы провода к опорам */
export function anchorWireEnds({
  path,
  isInTile,
  endCounts,
  endKey,
  group,
  heights,
  offsets,
  findWireSupport,
  supportReach,
  supportY,
  addWire,
  wireY,
}: Pick<WireParts, 'path' | 'isInTile' | 'endCounts' | 'endKey' | 'group' | 'heights' | 'offsets' | 'findWireSupport' | 'supportReach' | 'supportY' | 'addWire' | 'wireY'>) {
  for (const [end, inner] of [
    [0, 0],
    [path.length - 2, path.length - 4],
  ]) {
    const x = path[end];
    const y = path[end + 1];
    if (!isInTile(x, y) || endCounts.get(endKey(path, end, group))! > 1) {
      continue;
    }
    const endLength = vectorLength(path[inner + 2] - path[inner], path[inner + 3] - path[inner + 1]) || 1;
    const dirX = (path[inner + 2] - path[inner]) / endLength;
    const dirY = (path[inner + 3] - path[inner + 1]) / endLength;
    const z = heights ? heights[end / 2] : 0;
    for (const side of new Set(offsets.map((offset: number) => Math.sign(offset) || 1))) {
      let outX: number;
      let outY: number;
      let reach = 0;
      for (const swing of [0, 0.6, -0.6, 1.1, -1.1]) {
        const cos = Math.cos(swing);
        const sin = Math.sin(swing);
        outX = -dirY * side * cos + dirX * sin;
        outY = dirX * side * cos + dirY * sin;
        if ((reach = findWireSupport(x, y, z, outX, outY, supportReach, supportY + 0.7))) {
          break;
        }
      }
      if (reach) {
        for (const offset of offsets) {
          if ((Math.sign(offset) || 1) == side) {
            addWire(x - dirY * offset, y + dirX * offset, z + wireY, x + outX! * reach, y + outY! * reach, z + supportY + 0.7);
          }
        }
      }
    }
  }
}

/** поперечные растяжки через тридцать метров, если с обеих сторон есть опора */
export function addCrossSpans({
  nextAt,
  segmentLength,
  x,
  dirX,
  y,
  dirY,
  fromZ,
  toZ,
  isInTile,
  findWireSupport,
  supportReach,
  supportY,
  addWire,
}: Pick<WireParts, 'nextAt' | 'segmentLength' | 'x' | 'dirX' | 'y' | 'dirY' | 'fromZ' | 'toZ' | 'isInTile' | 'findWireSupport' | 'supportReach' | 'supportY' | 'addWire'>) {
  for (; nextAt < segmentLength; nextAt += 30) {
    const x2 = x + dirX * nextAt;
    const y2 = y + dirY * nextAt;
    const z = fromZ + ((toZ - fromZ) * nextAt) / segmentLength;
    if (
      !isInTile(x2, y2) ||
      (z < 0.6 && isOnBridgeApproach(x2, y2, 1.5)) ||
      workerCityState.extraClearSpots.some((circle) => circle[3] && vectorLength(x2 - circle[0], y2 - circle[1]) < circle[3])
    ) {
      continue;
    }
    const leftReach = findWireSupport(x2, y2, z, -dirY, dirX, supportReach, supportY + 0.7);
    const rightReach = leftReach && findWireSupport(x2, y2, z, dirY, -dirX, supportReach, supportY + 0.7);
    if (rightReach) {
      addWire(x2 - dirY * leftReach, y2 + dirX * leftReach, z + supportY + 0.7, x2, y2, z + supportY);
      addWire(x2, y2, z + supportY, x2 + dirY * rightReach, y2 - dirX * rightReach, z + supportY + 0.7);
    }
  }
  return nextAt;
}
