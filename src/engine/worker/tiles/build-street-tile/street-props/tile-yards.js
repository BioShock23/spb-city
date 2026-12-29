import { tileYardPlots, buildingHits } from '../../ground-mask.js';
import { vectorLength } from '../../../../shared/math/vector-length.js';
import { isInSummerGarden } from '../../../landmarks/central-sights.js';
import { furnishYards } from '../../../places/courtyards.js';
import { hash01, TILE_SIZE } from '../../../../shared/city/grid.js';
import { workerCityState } from '../../worker-city.js';

/** дворовая мелочь: только в кольце от полутора до пятнадцати километров от центра */
export function furnishTileYards({ tile, originX, originY, claimSpot, propKit, roadGrid, isOnLawn, cars }) {
  const yardPlots = tileYardPlots(tile, originX, originY).slice();
  const centerDistance = vectorLength(originX + 250, originY + 250);
  if (centerDistance > 1500 && centerDistance < 15000 && !isInSummerGarden(originX + 250, originY + 250)) {
    furnishYards({
      far: centerDistance > 4600,
      L: yardPlots,
      hash: hash01,
      ox: originX,
      oy: originY,
      TILE: TILE_SIZE,
      ok: claimSpot,
      K: propKit,
      road: (x, y, radius) => roadGrid(x, y, radius),
      lawn: isOnLawn,
      ray: (x, y, dirX, dirY, reach) => buildingHits.ray(tile, x, y, dirX, dirY, reach, 2),
      sq: (x, y, radius) =>
        buildingHits.sq(tile, x, y, radius) ||
        cars.some((value, i) => i % 4 == 0 && Math.abs(value + originX - x) < 3 && Math.abs(originY - cars[i + 1] - y) < 3) ||
        (workerCityState.pathsByTile.get(tile) || []).some((way) =>
          way.p.some((coord, coordIndex) => coordIndex % 2 == 0 && vectorLength(coord - x, way.p[coordIndex + 1] - y) < 2.5),
        ),
    });
  }
}
