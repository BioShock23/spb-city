import { TILE_COLUMNS, TILE_ROWS, TILE_SIZE, tileIndexAt } from '../city/grid.js';

/** состав застройки плитки: плотность, жильё, центр, промзона */
function createTileUsage(city) {
  const cache = city.mix || (city.mix = new Map());
  return (tileKey) => {
    let usage = cache.get(tileKey);
    if (usage) {
      return usage;
    }
    const buildings = city.B;
    const firstBuilding = buildings.t0[tileKey];
    const areas = [0, 0, 0, 0];
    if (firstBuilding >= 0) {
      for (let b = firstBuilding; b < firstBuilding + buildings.tn[tileKey]; b++) {
        const ringStart = buildings.ring[buildings.r0[b]];
        const ringEnd = buildings.ring[buildings.r0[b] + 1];
        let area = 0;
        for (let i = ringStart, j = ringEnd - 1; i < ringEnd; j = i++) {
          area += buildings.px[j] * buildings.py[i] - buildings.px[i] * buildings.py[j];
        }
        area = (Math.abs(area) / 2) * Math.max(1, (buildings.h[b] - buildings.mh[b]) / 13);
        const style = buildings.st[b];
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
      ctr: areas[2] / total,
      ind: areas[3] / total,
    };
    cache.set(tileKey, usage);
    return usage;
  };
}

export function usageAround(city, x, y) {
  const usageOf = createTileUsage(city);
  const mix = {
    pop: 0,
    home: 0,
    ctr: 0,
    ind: 0,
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
      mix[key] += usage[key] / 5;
    }
  }
  return mix;
}

export const roadMidPoint = (road) => {
  const midIndex = road.p.length >> 2;
  return [road.p[midIndex * 2], road.p[midIndex * 2 + 1]];
};
