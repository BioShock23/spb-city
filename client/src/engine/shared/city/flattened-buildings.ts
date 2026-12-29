import { vectorLength } from '../math/vector-length.ts';
import type { City } from './decode.ts';

const flattenedBuildingSpots = [
  [-3061.9, -757.5],
  [-3026, -709.2],
  [-4770.3, -8899.8],
  [-2824, -6684],
];

/** понижает до метра ошибочные дома у заданных точек */
export function flattenWrongBuildings(city: City, tileIndexOf: (x: number, y: number) => number) {
  const buildings = city.buildings;
  for (const [x, y] of flattenedBuildingSpots) {
    let bestBuilding = -1;
    let bestDistance = 14;
    for (let rowOffset = -1; rowOffset < 2; rowOffset++) {
      for (let columnOffset = -1; columnOffset < 2; columnOffset++) {
        const firstBuilding = buildings.firstInTile[tileIndexOf(x + columnOffset * 400, y + rowOffset * 400)];
        if (firstBuilding === undefined || firstBuilding < 0) {
          continue;
        }
        const buildingCount = buildings.countInTile[tileIndexOf(x + columnOffset * 400, y + rowOffset * 400)];
        for (let buildingIndex = firstBuilding; buildingIndex < firstBuilding + buildingCount; buildingIndex++) {
          if (buildings.baseHeightQuarters[buildingIndex] > 9) {
            continue;
          }
          const ringStart = buildings.ring[buildings.firstRing[buildingIndex]];
          const ringEnd = buildings.ring[buildings.firstRing[buildingIndex] + 1];
          let centerX = 0;
          let centerY = 0;
          for (let i = ringStart; i < ringEnd; i++) {
            centerX += buildings.pointX[i] / (ringEnd - ringStart);
            centerY += buildings.pointY[i] / (ringEnd - ringStart);
          }
          const distance = vectorLength(centerX - x, centerY - y);
          if (distance < bestDistance) {
            bestDistance = distance;
            bestBuilding = buildingIndex;
          }
        }
      }
    }
    if (bestBuilding >= 0) {
      buildings.heightQuarters[bestBuilding] = 1;
      buildings.style[bestBuilding] = 8;
      buildings.flags[bestBuilding] &= -4;
    }
  }
}
