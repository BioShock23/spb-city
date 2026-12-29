import { hash01 } from '../../shared/city/grid.js';
import { roadMidPoint, usageAround } from '../../shared/traffic/density.js';

const parkingUsageWeights = {
  ctr: 0.74,
  home: 0.46,
  ind: 0.16,
  max: 0.8,
};

export const parkingOccupancy = (city, road) => {
  if (road.pk !== undefined) {
    return road.pk;
  }
  const usage = usageAround(city, ...roadMidPoint(road));
  const roll = hash01(road.i, 78);
  return (road.pk = Math.min(
    parkingUsageWeights.max,
    (usage.ctr * parkingUsageWeights.ctr +
      Math.max(0, 1 - usage.ctr - usage.ind) * parkingUsageWeights.home +
      usage.ind * parkingUsageWeights.ind) *
      Math.min(1, 0.45 + usage.pop) *
      (0.65 + 0.7 * roll),
  ));
};
