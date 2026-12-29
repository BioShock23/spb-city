import { vectorLength } from '../math/vector-length.js';

const flattenedBuildingSpots = [
  [-3061.9, -757.5],
  [-3026, -709.2],
  [-4770.3, -8899.8],
  [-2824, -6684],
];

/** понижает до метра ошибочные дома у заданных точек */
export function flattenWrongBuildings(city, tileIndexOf) {
  const buildings = city.B;
  for (const [x, y] of flattenedBuildingSpots) {
    let bestBuilding = -1;
    let bestDistance = 14;
    for (let rowOffset = -1; rowOffset < 2; rowOffset++) {
      for (let columnOffset = -1; columnOffset < 2; columnOffset++) {
        const firstBuilding = buildings.t0[tileIndexOf(x + columnOffset * 400, y + rowOffset * 400)];
        if (firstBuilding === undefined || firstBuilding < 0) {
          continue;
        }
        const buildingCount = buildings.tn[tileIndexOf(x + columnOffset * 400, y + rowOffset * 400)];
        for (let buildingIndex = firstBuilding; buildingIndex < firstBuilding + buildingCount; buildingIndex++) {
          if (buildings.mh[buildingIndex] > 9) {
            continue;
          }
          const ringStart = buildings.ring[buildings.r0[buildingIndex]];
          const ringEnd = buildings.ring[buildings.r0[buildingIndex] + 1];
          let centerX = 0;
          let centerY = 0;
          for (let i = ringStart; i < ringEnd; i++) {
            centerX += buildings.px[i] / (ringEnd - ringStart);
            centerY += buildings.py[i] / (ringEnd - ringStart);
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
      buildings.h[bestBuilding] = 1;
      buildings.st[bestBuilding] = 8;
      buildings.fl[bestBuilding] &= -4;
    }
  }
}
