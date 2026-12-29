import { hash01 } from '../../shared/city/grid.ts';
import { roadMidPoint, usageAround } from '../../shared/traffic/density.ts';
import type { City } from '../../shared/city/decode.ts';
import type { Road } from '../../shared/city/decode/roads-and-water.ts';

const parkingUsageWeights = {
  center: 0.74,
  home: 0.46,
  industrial: 0.16,
  max: 0.8,
};

export const parkingOccupancy = (city: City, road: Road) => {
  if (road.parkingOccupancy !== undefined) {
    return road.parkingOccupancy;
  }
  const usage = usageAround(city, ...roadMidPoint(road));
  const roll = hash01(road.index, 78);
  return (road.parkingOccupancy = Math.min(
    parkingUsageWeights.max,
    (usage.center * parkingUsageWeights.center +
      Math.max(0, 1 - usage.center - usage.industrial) * parkingUsageWeights.home +
      usage.industrial * parkingUsageWeights.industrial) *
      Math.min(1, 0.45 + usage.pop) *
      (0.65 + 0.7 * roll),
  ));
};
