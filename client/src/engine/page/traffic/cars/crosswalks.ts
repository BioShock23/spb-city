import { vectorLength } from '../../../shared/math/vector-length.ts';
import type { StreetNode } from '../../../shared/city/decode/roads-and-water.ts';
import type { City } from '../../../shared/city/decode.ts';

const TRAFFIC_LIGHT = 1;

const CROSSWALK = 3;

const crosswalkCellKey = (x: number, y: number) => Math.floor(x / 16) * 8191 + Math.floor(y / 16);

const addToCell = (grid: Map<number, StreetNode[]>, poi: StreetNode) => {
  const key = crosswalkCellKey(poi[1], poi[2]);
  if (grid.has(key)) {
    grid.get(key)!.push(poi);
  } else {
    grid.set(key, [poi]);
  }
};

const isNearLight = (lightGrid: Map<number, StreetNode[]>, poi: StreetNode) => {
  for (let cellDx = -2; cellDx < 3; cellDx++) {
    for (let cellDy = -2; cellDy < 3; cellDy++) {
      for (const light of lightGrid.get(crosswalkCellKey(poi[1] + cellDx * 16, poi[2] + cellDy * 16)) || []) {
        if (vectorLength(light[1] - poi[1], light[2] - poi[2]) < 30) {
          return true;
        }
      }
    }
  }
  return false;
};

/** переходы без светофора: только там машины уступают ждущему пешеходу */
export function createCrosswalkIndex(city: City) {
  const lightGrid = new Map<number, StreetNode[]>();
  const crosswalkGrid = new Map<number, StreetNode[]>();
  for (const poi of city.streetNodes) {
    if (poi[0] == TRAFFIC_LIGHT) {
      addToCell(lightGrid, poi);
    }
  }
  for (const poi of city.streetNodes) {
    if (poi[0] == CROSSWALK && !isNearLight(lightGrid, poi)) {
      addToCell(crosswalkGrid, poi);
    }
  }

  return function isNearCrosswalk(x: number, y: number) {
    for (let cellDx = -1; cellDx < 2; cellDx++) {
      for (let cellDy = -1; cellDy < 2; cellDy++) {
        for (const crosswalk of crosswalkGrid.get(crosswalkCellKey(x + cellDx * 16, y + cellDy * 16)) || []) {
          if (vectorLength(crosswalk[1] - x, crosswalk[2] - y) < 9) {
            return 1;
          }
        }
      }
    }
    return 0;
  };
}
