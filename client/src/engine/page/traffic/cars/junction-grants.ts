// @ts-nocheck
/** отзывает разрешение на проезд перекрёстков вместе с выданными на тот же проезд */
export const revokeGrant = (car, revoked) => {
  car.grants = car.grants.filter((grant) => {
    if (grant.crossingPaths !== revoked.crossingPaths) {
      return true;
    }
    grant.cluster.in.delete(car);
    return false;
  });
};

export const releaseAllGrants = (car) => {
  for (const grant of car.grants) {
    grant.cluster.in.delete(car);
  }
  car.grants = [];
};

/** забывает разрешения на уже пройденные перекрёстки */
export const dropPassedGrants = (car) => {
  car.grants = car.grants.filter((grant) => {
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
