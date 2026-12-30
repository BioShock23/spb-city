import { releaseAllGrants } from './junction-grants.ts';
import type { TrafficCar } from './car-record.ts';
import type { Grant } from './junction-grants.ts';

const { abs } = Math;

/** уступает кортежу: прижимается к краю и стоит, если не посреди перекрёстка */
export const sirenYieldAccel = (car: TrafficCar) => {
  if (
    car.sirenYield!.run ||
    car.currentPath.cluster ||
    car.grants.some(
      (grant: Grant) =>
        car.route.indexOf(grant.crossingPaths[0]) <= car.route.indexOf(car.currentPath) + 1 &&
        car.currentPath.len - car.at < car.halfLength + 3,
    )
  ) {
    return 99;
  }
  if (car.grants.length) {
    releaseAllGrants(car);
  }
  return abs(car.targetShift - car.sideShift) > 0.15 ? (3.2 - car.speed) * 1.4 : -2.6;
};
