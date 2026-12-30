import { buildSiteFences } from '../../places/construction-works.ts';
import { addBox } from '../../geometry/facades.ts';
import { TILE_SIZE } from '../../../shared/city/grid.ts';
import { nearestRoad, buildingRings } from '../tile-geometry.ts';
import { buildingHits } from '../ground-mask.ts';
import { vectorLength } from '../../../shared/math/vector-length.ts';
import type { StreetTileParts } from '../build-street-tile.ts';

/** заборы строек вокруг ближайшего дома */
export function addSiteFences({ solids, originX, originY, segments, tile, first, buildings }: Pick<StreetTileParts, 'solids' | 'originX' | 'originY' | 'segments' | 'tile' | 'first' | 'buildings'>) {
  buildSiteFences(solids, addBox, {
    originX,
    originY,
    tileSize: TILE_SIZE,
    road: (x: number, y: number) => nearestRoad(segments, x, y, 0.2),
    busy: (x: number, y: number, radius: number) => buildingHits.hitsSquare(tile, x, y, radius),
    find: (x: number, y: number) => {
      let found: { outline: number[]; height: number } | null = null;
      let nearest = 12;
      for (let buildingIndex = first; first >= 0 && buildingIndex < first + buildings.countInTile[tile]; buildingIndex++) {
        if (buildings.baseHeightQuarters[buildingIndex] > 9) {
          continue;
        }
        const outline = buildingRings(buildingIndex)[0];
        let centerX = 0;
        let centerY = 0;
        for (let i = 0; i < outline.length; i += 2) {
          centerX += (outline[i] * 2) / outline.length;
          centerY += (outline[i + 1] * 2) / outline.length;
        }
        const distance = vectorLength(centerX - x, centerY - y);
        if (distance < nearest) {
          nearest = distance;
          found = {
            outline,
            height: buildings.heightQuarters[buildingIndex] / 4,
          };
        }
      }
      return found;
    },
  });
}
