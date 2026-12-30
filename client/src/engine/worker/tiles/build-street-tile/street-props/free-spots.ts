import { workerCityState } from '../../worker-city.ts';
import { placeStreetLamps } from '../../../props/street-lamps.ts';
import { isOnBridgeApproach } from '../../../landmarks/nevsky-bridge.ts';
import { vectorLength } from '../../../../shared/math/vector-length.ts';
import { YARD_CLEARINGS } from '../../exclusions.ts';
import { isNearPath } from '../../../geometry/roads.ts';
import { buildingHits } from '../../ground-mask.ts';
import type { SegmentProbe } from '../../../props/street-lamps.ts';
import type { StreetTileParts } from '../../build-street-tile.ts';

/** круги, занятые знаками, остановками, скамейками, деревьями и фонарями */
export function collectOccupiedSpots({ instances, originX, originY, tile }: Pick<StreetTileParts, 'instances' | 'originX' | 'originY' | 'tile'>) {
  const occupied: number[][] = [];
  for (const kind of ['trafficLight', 'crossingSign', 'stop', 'metro', 'stat', 'bust', 'bench', 'mdoor', 'metroStairs']) {
    for (let i = 0; i < (instances[kind] || []).length; i += 8) {
      occupied.push([
        instances[kind][i] + originX,
        originY - instances[kind][i + 2],
        kind == 'stop' || kind == 'metroStairs' ? 4 : kind == 'metro' || kind == 'mdoor' ? 3 : 1.3,
      ]);
    }
  }
  for (const node of workerCityState.pointsByTile.get(tile) || []) {
    if (node[0] == 0) {
      occupied.push([node[1], node[2], 0.8]);
    }
  }
  const lamps = placeStreetLamps(tile);
  for (let i = 0; i < lamps.length; i += 5) {
    occupied.push([lamps[i] + originX, originY - lamps[i + 2], 0.7]);
  }
  return occupied;
}

/** проверка: круг не задевает дорогу, занятые места, дорожки, дома и арки */
export function createFreeSpotTest(roadGrid: SegmentProbe, occupied: number[][], tile: number) {
  return (x: number, y: number, radius: number, margin = 0) =>
    !roadGrid(x, y, 0.25 + radius * 0.4) &&
    !isOnBridgeApproach(x, y, radius) &&
    !workerCityState.extraClearSpots.some((circle) => vectorLength(x - circle[0], y - circle[1]) < circle[2] + radius + margin) &&
    !occupied.some((item: number[]) => {
      const reach = item[2] + radius;
      const dx = item[0] - x;
      const dy = item[1] - y;
      return dx < reach && dx > -reach && dy < reach && dy > -reach && dx * dx + dy * dy < reach * reach;
    }) &&
    !YARD_CLEARINGS.some((circle) => vectorLength(x - circle[0], y - circle[1]) < circle[2]) &&
    !isNearPath(tile, x, y, 1.9 + radius) &&
    !buildingHits.hitsSquare(tile, x, y, radius + 0.25) &&
    !(workerCityState.passagesByTileWorkerCity.get(tile) || []).some(
      (passage) =>
        vectorLength(passage.path[0] - x, passage.path[1] - y) < 5 ||
        vectorLength(passage.path[passage.path.length - 2] - x, passage.path[passage.path.length - 1] - y) < 5,
    );
}
