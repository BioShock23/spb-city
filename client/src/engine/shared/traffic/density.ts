import { TILE_COLUMNS, TILE_ROWS, TILE_SIZE, tileIndexAt } from '../city/grid.ts';
import type { City } from '../city/decode.ts';
import type { Road } from '../city/decode/roads-and-water.ts';
import type { Vec2 } from '../math/vec3.ts';

/** состав застройки: плотность, центр, промзона */
export interface TileUsage {
  pop: number;
  home: number;
  center: number;
  industrial: number;
}

/** состав застройки плитки: плотность, жильё, центр, промзона */
function createTileUsage(city: City) {
  const cache = city.mix || (city.mix = new Map());
  return (tileKey: number) => {
    let usage = cache.get(tileKey);
    if (usage) {
      return usage;
    }
    const buildings = city.buildings;
    const firstBuilding = buildings.firstInTile[tileKey];
    const areas = [0, 0, 0, 0];
    if (firstBuilding >= 0) {
      for (let b = firstBuilding; b < firstBuilding + buildings.countInTile[tileKey]; b++) {
        const ringStart = buildings.ring[buildings.firstRing[b]];
        const ringEnd = buildings.ring[buildings.firstRing[b] + 1];
        let area = 0;
        for (let i = ringStart, j = ringEnd - 1; i < ringEnd; j = i++) {
          area += buildings.pointX[j] * buildings.pointY[i] - buildings.pointX[i] * buildings.pointY[j];
        }
        area = (Math.abs(area) / 2) * Math.max(1, (buildings.heightQuarters[b] - buildings.baseHeightQuarters[b]) / 13);
        const style = buildings.style[b];
        areas[0] += area;
        if (style == 0 || style == 6 || style == 10) {
          areas[2] += area;
        }
        if (style == 5 || style == 7) {
          areas[3] += style == 5 ? area : area * 0.5;
        } else if (style != 4 && style != 6) {
          areas[1] += area;
        }
      }
    }
    const total = areas[0] || 1;
    usage = {
      pop: areas[0] / (TILE_SIZE * TILE_SIZE),
      home: areas[1] / total,
      center: areas[2] / total,
      industrial: areas[3] / total,
    };
    cache.set(tileKey, usage);
    return usage;
  };
}

export function usageAround(city: City, x: number, y: number) {
  const usageOf = createTileUsage(city);
  const mix = {
    pop: 0,
    home: 0,
    center: 0,
    industrial: 0,
  };
  for (const [dx, dy] of [
    [0, 0],
    [200, 0],
    [-200, 0],
    [0, 200],
    [0, -200],
  ]) {
    const tileKey = tileIndexAt(x + dx, y + dy);
    if (tileKey < 0 || tileKey >= TILE_COLUMNS * TILE_ROWS) {
      continue;
    }
    const usage = usageOf(tileKey);
    for (const key in mix) {
      mix[key as keyof TileUsage] += usage[key as keyof TileUsage] / 5;
    }
  }
  return mix;
}

export const roadMidPoint = (road: Road): Vec2 => {
  const midIndex = road.points.length >> 2;
  return [road.points[midIndex * 2], road.points[midIndex * 2 + 1]];
};
