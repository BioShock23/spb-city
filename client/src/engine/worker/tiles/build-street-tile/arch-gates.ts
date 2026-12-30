import { buildingRings } from '../tile-geometry.ts';
import { vectorLength } from '../../../shared/math/vector-length.ts';
import { hash01 } from '../../../shared/city/grid.ts';
import { streetFrontKind } from '../../geometry/buildings.ts';
import { workerCityState } from '../worker-city.ts';
import { addBox } from '../../geometry/facades.ts';
import type { StreetTileParts } from '../build-street-tile.ts';

/** распахнутые кованые ворота в арках домов */
export function addArchGates({ first, buildings, tile, segments, originX, originY, isInTile, solids }: Pick<StreetTileParts, 'first' | 'buildings' | 'tile' | 'segments' | 'originX' | 'originY' | 'isInTile' | 'solids'>) {
  if (first >= 0) {
    for (let buildingIndex = first; buildingIndex < first + buildings.countInTile[tile]; buildingIndex++) {
      const arches = buildings.arch.get(buildingIndex);
      if (!arches || (buildings.style[buildingIndex] > 1 && buildings.style[buildingIndex] != 6)) {
        continue;
      }
      const outline = buildingRings(buildingIndex)[0];
      const pointCount = outline.length;
      for (const arch of arches) {
        const i = arch[0] * 2;
        const next = (i + 2) % pointCount;
        const edgeLength = vectorLength(outline[next] - outline[i], outline[next + 1] - outline[i + 1]);
        if (
          !(edgeLength > 3) ||
          hash01(Math.round(outline[i] + arch[1]), Math.round(outline[i + 1])) > 0.62 ||
          !streetFrontKind(outline, i, segments)
        ) {
          continue;
        }
        const dirX = (outline[next] - outline[i]) / edgeLength;
        const dirY = (outline[next + 1] - outline[i + 1]) / edgeLength;
        const halfWidth = (arch[2] ? 1.2 : 1.8) - 0.08;
        const ironColor = [26, 30, 30];
        const angle = Math.atan2(dirY, dirX);
        const x = outline[i] + dirX * arch[1];
        const y = outline[i + 1] + dirY * arch[1];
        if (
          (workerCityState.passagesByTileWorkerCity.get(tile) || []).some((passage) => {
            const path = passage.path;
            const pointCount = path.length;
            const isFacingArch = (x2: number, y2: number, toX: number, toY: number) =>
              vectorLength(x2 - x, y2 - y) < 2.5 &&
              (-(toX - x2) * dirY + (toY - y2) * dirX) / (vectorLength(toX - x2, toY - y2) || 1) > 0.95;
            return (
              isFacingArch(path[0], path[1], path[2], path[3]) ||
              isFacingArch(path[pointCount - 2], path[pointCount - 1], path[pointCount - 4], path[pointCount - 3])
            );
          })
        ) {
          for (const side of [-1, 1]) {
            const x = outline[i] + dirX * (arch[1] + side * halfWidth) - originX;
            const y = outline[i + 1] + dirY * (arch[1] + side * halfWidth) - originY;
            const swing = angle + Math.PI / 2 + side * 0.3;
            const cos = Math.cos(swing);
            const sin = Math.sin(swing);
            const leafWidth = halfWidth - 0.1;
            if (isInTile(x + originX, y + originY)) {
              for (const railY of [0.35, 2.3]) {
                addBox(
                  solids,
                  x + cos * (leafWidth / 2 + 0.5),
                  y + sin * (leafWidth / 2 + 0.5),
                  railY,
                  swing,
                  leafWidth / 2,
                  0.02,
                  0.05,
                  ironColor,
                );
              }
              for (let k = 0; k <= 6; k++) {
                const along = 0.5 + (leafWidth * k) / 6;
                addBox(
                  solids,
                  x + cos * along,
                  y + sin * along,
                  0.2,
                  swing,
                  0.014,
                  0.014,
                  2.2 + 0.3 * Math.sin(((k / 6) * Math.PI) / 2),
                  ironColor,
                );
              }
            }
          }
        }
      }
    }
  }
}
