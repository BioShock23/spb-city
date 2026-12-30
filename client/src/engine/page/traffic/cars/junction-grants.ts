import type { Cluster } from './road-nodes.ts';
import type { CarPath } from './path-geometry.ts';
import type { TrafficCar } from './car-record.ts';

/** разрешение на проезд перекрёстка */
export interface Grant {
  cluster: Cluster;
  crossingPaths: CarPath[];
  approach: CarPath | undefined;
  out: CarPath | null;
  last: CarPath;
}

/** отзывает разрешение на проезд перекрёстков вместе с выданными на тот же проезд */
export const revokeGrant = (car: TrafficCar, revoked: Grant) => {
  car.grants = car.grants.filter((grant: Grant) => {
    if (grant.crossingPaths !== revoked.crossingPaths) {
      return true;
    }
    grant.cluster.in.delete(car);
    return false;
  });
};

export const releaseAllGrants = (car: TrafficCar) => {
  for (const grant of car.grants) {
    grant.cluster.in.delete(car);
  }
  car.grants = [];
};

/** забывает разрешения на уже пройденные перекрёстки */
export const dropPassedGrants = (car: TrafficCar) => {
  car.grants = car.grants.filter((grant: Grant) => {
    let toExit = -car.routeDistance + car.halfLength + 0.4;
    const lastIndex = car.route.indexOf(grant.last);
    if (lastIndex < 0) {
      return false;
    }
    for (let i = 0; i <= lastIndex; i++) {
      toExit += car.route[i].len;
    }
    return toExit > 0;
  });
};
