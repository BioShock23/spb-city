import { tileYardPlots, buildingHits } from '../../ground-mask.ts';
import { vectorLength } from '../../../../shared/math/vector-length.ts';
import { isInSummerGarden } from '../../../landmarks/central-sights.ts';
import { furnishYards } from '../../../places/courtyards.ts';
import { hash01, TILE_SIZE } from '../../../../shared/city/grid.ts';
import { workerCityState } from '../../worker-city.ts';
import type { ClaimSpot } from '../../../props/street-clutter.ts';
import type { SegmentProbe } from '../../../props/street-lamps.ts';
import type { StreetTileParts } from '../../build-street-tile.ts';

/** дворовая мелочь: только в кольце от полутора до пятнадцати километров от центра */
interface TileYardParts extends Pick<StreetTileParts, 'tile' | 'originX' | 'originY' | 'propKit' | 'isOnLawn' | 'cars'> {
  claimSpot: ClaimSpot;
  roadGrid: SegmentProbe;
}

export function furnishTileYards({ tile, originX, originY, claimSpot, propKit, roadGrid, isOnLawn, cars }: TileYardParts) {
  const yardPlots = tileYardPlots(tile, originX, originY).slice();
  const centerDistance = vectorLength(originX + 250, originY + 250);
  if (centerDistance > 1500 && centerDistance < 15000 && !isInSummerGarden(originX + 250, originY + 250)) {
    furnishYards({
      far: centerDistance > 4600,
      yardPlots,
      hash: hash01,
      originX,
      originY,
      tileSize: TILE_SIZE,
      ok: claimSpot,
      propKit,
      road: (x, y, radius) => roadGrid(x, y, radius),
      lawn: isOnLawn,
      ray: (x: number, y: number, dirX: number, dirY: number, reach: number) => buildingHits.ray(tile, x, y, dirX, dirY, reach, 2),
      isObstructed: (x: number, y: number, radius: number) =>
        buildingHits.hitsSquare(tile, x, y, radius) ||
        cars.some((value: number, i: number) => i % 4 == 0 && Math.abs(value + originX - x) < 3 && Math.abs(originY - cars[i + 1] - y) < 3) ||
        (workerCityState.pathsByTile.get(tile) || []).some((way) =>
          (way.path as Float32Array).some((coord: number, coordIndex: number) => coordIndex % 2 == 0 && vectorLength(coord - x, way.path[coordIndex + 1] - y) < 2.5),
        ),
    });
  }
}
