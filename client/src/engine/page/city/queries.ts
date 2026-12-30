import { CITY_MIN_X, CITY_MIN_Y, TILE_COLUMNS, TILE_ROWS, TILE_SIZE, tileIndexAt } from '../../shared/city/grid.ts';
import type { Buildings } from '../../shared/city/decode/buildings.ts';

/** проверка, внутри ли точка дома, с кэшем плиток */
/** Дома плитки, разложенные по клеткам двадцать на двадцать. */
interface TileGrid {
  originX: number;
  originY: number;
  cellStarts: Uint32Array;
  buildingIds: Uint32Array;
}

export function createBuildingHitTest(buildings: Buildings) {
  const SUBCELL = TILE_SIZE / 20;
  const cache = new Map<number, TileGrid>();
  const buildTileGrid = (tileId: number) => {
    const cells = Array.from(
      {
        length: 400,
      },
      (): number[] => [],
    );
    const column = tileId % TILE_COLUMNS;
    const row = (tileId / TILE_COLUMNS) | 0;
    const originX = CITY_MIN_X + column * TILE_SIZE;
    const originY = CITY_MIN_Y + row * TILE_SIZE;
    for (let rowStep = -1; rowStep < 2; rowStep++) {
      for (let columnStep = -1; columnStep < 2; columnStep++) {
        const neighborTile = tileId + columnStep + rowStep * TILE_COLUMNS;
        const tileStart = buildings.firstInTile[neighborTile];
        if (tileStart >= 0) {
          for (let building = tileStart; building < tileStart + buildings.countInTile[neighborTile]; building++) {
            if (buildings.baseHeightQuarters[building] > 8) {
              continue;
            }
            const ringIndex = buildings.firstRing[building];
            const ringStart = buildings.ring[ringIndex];
            const ringEnd = buildings.ring[ringIndex + 1];
            let minX = 1000000000;
            let maxX = -1000000000;
            let minY = 1000000000;
            let maxY = -1000000000;
            for (let i = ringStart; i < ringEnd; i++) {
              const x = buildings.pointX[i];
              const y = buildings.pointY[i];
              if (x < minX) {
                minX = x;
              }
              if (x > maxX) {
                maxX = x;
              }
              if (y < minY) {
                minY = y;
              }
              if (y > maxY) {
                maxY = y;
              }
            }
            if (maxX < originX || maxY < originY || minX > originX + TILE_SIZE || minY > originY + TILE_SIZE) {
              continue;
            }
            const subcellOf = (offset: number) => Math.max(0, Math.min(19, Math.floor(offset / SUBCELL)));
            for (let cellY = subcellOf(minY - originY); cellY <= subcellOf(maxY - originY); cellY++) {
              for (let cellX = subcellOf(minX - originX); cellX <= subcellOf(maxX - originX); cellX++) {
                cells[cellY * 20 + cellX].push(building);
              }
            }
          }
        }
      }
    }
    const starts = new Uint32Array(401);
    cells.forEach((cell, i) => (starts[i + 1] = starts[i] + cell.length));
    const grid = {
      originX,
      originY,
      cellStarts: starts,
      buildingIds: Uint32Array.from(cells.flat()),
    };
    if (cache.size > 23) {
      cache.delete(cache.keys().next().value!);
    }
    cache.set(tileId, grid);
    return grid;
  };
  let lastTile = -1;
  let lastGrid: TileGrid = null!;
  return (x: number, y: number) => {
    const tileId = tileIndexAt(x, y);
    if (tileId !== lastTile) {
      if (!(tileId >= 0 && tileId < TILE_COLUMNS * TILE_ROWS)) {
        return false;
      }
      lastGrid = cache.get(tileId) || buildTileGrid(tileId);
      lastTile = tileId;
    }
    const cellIndex = Math.min(19, ((x - lastGrid.originX) / SUBCELL) | 0) + 20 * Math.min(19, ((y - lastGrid.originY) / SUBCELL) | 0);
    const { pointX: px, pointY: py, ring, firstRing: r0 } = buildings;
    for (let k = lastGrid.cellStarts[cellIndex], kEnd = lastGrid.cellStarts[cellIndex + 1]; k < kEnd; k++) {
      const building = lastGrid.buildingIds[k];
      let isInside = false;
      for (let ringIndex = r0[building], lastRing = r0[building + 1]; ringIndex < lastRing; ringIndex++) {
        const ringStart = ring[ringIndex];
        const ringEnd = ring[ringIndex + 1];
        for (let i = ringStart, j = ringEnd - 1; i < ringEnd; j = i++) {
          if (py[i] > y != py[j] > y && x < ((px[j] - px[i]) * (y - py[i])) / (py[j] - py[i]) + px[i]) {
            isInside = !isInside;
          }
        }
      }
      if (isInside) {
        return true;
      }
    }
    return false;
  };
}
