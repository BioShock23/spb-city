/** отзывает разрешение на проезд перекрёстков вместе с выданными на тот же проезд */
export const revokeGrant = (car, revoked) => {
  car.gr = car.gr.filter((grant) => {
    if (grant.Z !== revoked.Z) {
      return true;
    }
    grant.cl.in.delete(car);
    return false;
  });
};

export const releaseAllGrants = (car) => {
  for (const grant of car.gr) {
    grant.cl.in.delete(car);
  }
  car.gr = [];
};

/** забывает разрешения на уже пройденные перекрёстки */
export const dropPassedGrants = (car) => {
  car.gr = car.gr.filter((grant) => {
    let toExit = -car.s + car.hl + 0.4;
    const lastIndex = car.rt.indexOf(grant.last);
    if (lastIndex < 0) {
      return false;
    }
    for (let i = 0; i <= lastIndex; i++) {
      toExit += car.rt[i].len;
    }
    return toExit > 0;
  });
};
