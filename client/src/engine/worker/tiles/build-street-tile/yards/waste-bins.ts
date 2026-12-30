import { workerCityState } from '../../worker-city.ts';
import { hash01 } from '../../../../shared/city/grid.ts';
import { vectorLength } from '../../../../shared/math/vector-length.ts';
import { signedDistance } from './yard-obstacles.ts';
import type { YardParts } from '../yards.ts';

/** мусорные площадки у дворовых проездов */
export function placeWasteBins({ tile, boxes, isInPark, reserveCarSpot, propKit, originX, originY }: Pick<YardParts, 'tile' | 'boxes' | 'isInPark' | 'reserveCarSpot' | 'propKit' | 'originX' | 'originY'>) {
  for (const way of workerCityState.pathsByTile.get(tile) || []) {
    if (way.kind != 3 || way.path.length < 4) {
      continue;
    }
    const path = way.path;
    const i = ((hash01(Math.round(path[0]), Math.round(path[1]) + 4) * (path.length / 2 - 1)) | 0) * 2;
    const dx = path[i + 2] - path[i];
    const dy = path[i + 3] - path[i + 1];
    const segmentLength = vectorLength(dx, dy);
    if (!(
      segmentLength < 11 ||
      hash01(Math.round(path[0]) + 3, Math.round(path[1])) > 0.34 ||
      vectorLength(path[0] - 300, path[1] + 500) < 1600
    )) {
      for (const side of [1, -1]) {
        const x = path[i] + dx * 0.5 - (dy / segmentLength) * side * 3.6;
        const y = path[i + 1] + dy * 0.5 + (dx / segmentLength) * side * 3.6;
        if (
          [-2.2, 2.2].every(
            (offset) =>
              !boxes.some(
                (box) =>
                  x + (dx / segmentLength) * offset > box[0] &&
                  x + (dx / segmentLength) * offset < box[2] &&
                  y + (dy / segmentLength) * offset > box[1] &&
                  y + (dy / segmentLength) * offset < box[3] &&
                  signedDistance(box[4], x + (dx / segmentLength) * offset, y + (dy / segmentLength) * offset) < 1.7,
              ),
          ) &&
          !isInPark(x, y) &&
          reserveCarSpot(x, y, dx / segmentLength, dy / segmentLength)
        ) {
          propKit.bins(x - originX, y - originY, 0.17, Math.atan2(dy * side, dx * side), hash01(Math.round(x), Math.round(y)));
          break;
        }
      }
    }
  }
}
