import { overlapsSummerGarden, placeGardenBenches, isInSummerGarden } from '../../landmarks/central-sights.ts';
import { TILE_SIZE, hash01 } from '../../../shared/city/grid.ts';
import { workerCityState } from '../worker-city.ts';
import { vectorLength } from '../../../shared/math/vector-length.ts';
import { YARD_CLEARINGS } from '../exclusions.ts';
import { buildingHits } from '../ground-mask.ts';
import { nearestRoad } from '../tile-geometry.ts';
import type { StreetTileParts } from '../build-street-tile.ts';

/** скамейки вдоль дорожек на газонах и в Летнем саду */
export function placeParkBenches({ originX, originY, addInstance, isInTile, tile, isOnLawn, segments }: Pick<StreetTileParts, 'originX' | 'originY' | 'addInstance' | 'isInTile' | 'tile' | 'isOnLawn' | 'segments'>) {
  if (overlapsSummerGarden(originX, originY, TILE_SIZE)) {
    placeGardenBenches(addInstance, isInTile);
  }
  for (const way of workerCityState.pathsByTile.get(tile) || []) {
    const path = way.path;
    if (isInSummerGarden(path[0], path[1])) {
      continue;
    }
    let nextAt = 9;
    for (let i = 0; i < path.length - 2; i += 2) {
      const dx = path[i + 2] - path[i];
      const dy = path[i + 3] - path[i + 1];
      const segmentLength = vectorLength(dx, dy);
      for (; nextAt < segmentLength; nextAt += 24) {
        const roll = hash01(path[i] * 2 + nextAt, path[i + 1] * 2);
        const side = roll < 0.5 ? 1 : -1;
        if (roll > 0.3 && roll < 0.55) {
          continue;
        }
        const x = path[i] + (dx / segmentLength) * nextAt;
        const y = path[i + 1] + (dy / segmentLength) * nextAt;
        const nx = (-dy / segmentLength) * side;
        const ny = (dx / segmentLength) * side;
        if (
          !YARD_CLEARINGS.some((circle) => vectorLength(x - circle[0], y - circle[1]) < circle[2] && circle[2] > 44) &&
          isInTile(x + nx * 4, y + ny * 4) &&
          isOnLawn(x + nx * 3.6, y + ny * 3.6) &&
          isOnLawn(x - nx * 4.5, y - ny * 4.5) &&
          isInTile(x - nx * 5, y - ny * 5) &&
          !buildingHits.in(tile, x + nx * 2.6, y + ny * 2.6) &&
          ((roll * 97) % 1 < 0.3 || (!nearestRoad(segments, x, y, 7) && !buildingHits.hitsSquare(tile, x, y, 9)))
        ) {
          addInstance('bench', x + nx * 2.6, y + ny * 2.6, 0.15, Math.atan2(-nx, ny), 1, 1, 1, roll);
        }
      }
      nextAt -= segmentLength;
    }
  }
}
