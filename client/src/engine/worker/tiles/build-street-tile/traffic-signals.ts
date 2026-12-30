import { workerCityState } from '../worker-city.ts';
import { YARD_CLEARINGS } from '../exclusions.ts';
import { vectorLength } from '../../../shared/math/vector-length.ts';
import { buildingHits } from '../ground-mask.ts';
import { isNearPath } from '../../geometry/roads.ts';
import type { StreetTileParts } from '../build-street-tile.ts';

/** светофоры, затем снятие светофоров и знаков, мешающих пешеходам */
export function placeTrafficSignals({ tile, isInTile, isOnRoadway, findNearestRoad, addInstance, instances, originX, originY }: Pick<StreetTileParts, 'tile' | 'isInTile' | 'isOnRoadway' | 'findNearestRoad' | 'addInstance' | 'instances' | 'originX' | 'originY'>) {
  for (const [x, y, z, dirX, dirY, sideOffset, data] of workerCityState.stairsByTile.get(tile) || []) {
    const x2 = x + dirY * sideOffset;
    const y2 = y - dirX * sideOffset;
    if (
      isInTile(x2, y2) &&
      !YARD_CLEARINGS.some((circle) => vectorLength(x2 - circle[0], y2 - circle[1]) < circle[2]) &&
      !isOnRoadway(x2, y2) &&
      !buildingHits.hitsSquare(tile, x2, y2, 0.2)
    ) {
      const near = findNearestRoad(x2, y2, 12);
      addInstance('trafficLight', x2, y2, (near ? near.z : z) + 0.12, Math.atan2(-dirX, dirY), 1, 1, 1, data);
    }
  }
  for (const kind of ['trafficLight', 'crossingSign']) {
    for (let i = instances[kind].length - 8; i >= 0; i -= 8) {
      if (
        isNearPath(tile, instances[kind][i] + originX, originY - instances[kind][i + 2], 1.75) ||
        (kind == 'crossingSign' &&
          instances[kind][i + 1] < 1 &&
          isOnRoadway(instances[kind][i] + originX, originY - instances[kind][i + 2]))
      ) {
        instances[kind].splice(i, 8);
      }
    }
  }
}
