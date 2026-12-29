import { vectorLength } from '../math/vector-length.ts';
import type { City } from './decode.ts';
import type { Road } from './decode/roads-and-water.ts';

const BRIDGE_PIER_EXCLUSIONS = [
  [-5856.5, -2175.5, 306],
  [-5542, 3057.5, 226],
  [9874, -9484, 285],
  [4668, 408, 62, 1],
  [4856, 397, 62, 1],
];

export const isPierExcluded = (road: Road, x: number, y: number) =>
  BRIDGE_PIER_EXCLUSIONS.some((zone) => (zone[3] || road.roadClass == 0) && vectorLength(x - zone[0], y - zone[1]) < zone[2]);

export const isTroitskyBridge = (city: City, road: Road) => {
  if (!road.isBridge) {
    return false;
  }
  if (city.names[road.nameIndex - 1] == 'Троицкий мост') {
    return true;
  }
  const path = road.points;
  const lengthM = path.length;
  return (
    road.roadClass == 6 &&
    road.isOverWater &&
    lengthM > 40 &&
    Math.abs(vectorLength(path[lengthM - 2] - path[0], path[lengthM - 1] - path[1]) - 554) < 6 &&
    vectorLength((path[0] + path[lengthM - 2]) / 2 - 651, (path[1] + path[lengthM - 1]) / 2 - 1081) < 25
  );
};
