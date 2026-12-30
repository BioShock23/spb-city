import { workerCityState } from '../../worker-city.ts';
import { buildingRings } from '../../tile-geometry.ts';
import { TILE_SIZE } from '../../../../shared/city/grid.ts';

/** контур дома, его рамка и велик ли дом */
export type NearBuilding = [outline: number[], minX: number, minY: number, maxX: number, maxY: number, isBig: boolean];

/** дома плитки и её соседей с рамками и число крупных домов среди них */
export function collectNearBuildings(tile: number, originX: number, originY: number) {
  const buildings = workerCityState.workerCity.buildings;
  const boxes: NearBuilding[] = [];
  const tileColumns = 65;
  let bigCount = 0;
  for (const offset of [0, -1, 1, -tileColumns, tileColumns, -tileColumns - 1, -tileColumns + 1, tileColumns - 1, tileColumns + 1]) {
    const tileIndex = tile + offset;
    const first = buildings.firstInTile[tileIndex];
    if (first >= 0) {
      for (let i = first; i < first + buildings.countInTile[tileIndex]; i++) {
        if (buildings.baseHeightQuarters[i] > 9) {
          continue;
        }
        const outline = buildingRings(i)[0];
        let minX = 1000000000;
        let minY = 1000000000;
        let maxX = -1000000000;
        let maxY = -1000000000;
        for (let i = 0; i < outline.length; i += 2) {
          minX = Math.min(minX, outline[i]);
          maxX = Math.max(maxX, outline[i]);
          minY = Math.min(minY, outline[i + 1]);
          maxY = Math.max(maxY, outline[i + 1]);
        }
        if (maxX < originX - 40 || minX > originX + TILE_SIZE + 40 || maxY < originY - 40 || minY > originY + TILE_SIZE + 40) {
          continue;
        }
        const isBig =
          (buildings.style[i] == 2 || buildings.style[i] == 3 || buildings.style[i] == 8 || buildings.style[i] == 1) &&
          (maxX - minX) * (maxY - minY) > 300;
        if (isBig) {
          bigCount++;
        }
        boxes.push([outline, minX, minY, maxX, maxY, isBig]);
      }
    }
  }
  return { boxes, bigCount };
}
