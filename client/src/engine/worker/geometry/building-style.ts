// @ts-nocheck
import { hash01 } from '../../shared/city/grid.ts';
import { isSleepingDistrict } from '../tiles/district-helpers.ts';
import { workerCityState } from '../tiles/worker-city.ts';
import { buildingSeed } from './buildings/kit.ts';
import { districtRandom } from './buildings/add-building-roof.ts';

export const pickBuildingStyle = (building: number) => {
  const buildings = workerCityState.workerCity.buildings;
  const firstPoint = buildings.ring[buildings.firstRing[building]];
  const x = buildings.pointX[firstPoint];
  const y = buildings.pointY[firstPoint];
  const blockRoll = districtRandom(building, 3);
  const ownRoll = hash01(buildingSeed(building), 12);
  const roll = ownRoll < 0.2 ? ownRoll * 5 : blockRoll;
  return isSleepingDistrict(x, y)
    ? roll < 0.24
      ? 0
      : roll < 0.5
        ? 1
        : roll < 0.72
          ? 2
          : roll < (y > 0 ? 0.94 : 0.84)
            ? 3
            : 4
    : roll < 0.72
      ? 0
      : roll < 0.84
        ? 1
        : roll < 0.93
          ? 2
          : 3;
};

export const encodeBuildingStyle = (building: number) =>
  (pickBuildingStyle(building) * 51 + Math.floor(hash01(buildingSeed(building), 1) * 50.9)) / 255 + 0.0001;
