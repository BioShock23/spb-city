const { abs } = Math;

/** уступает кортежу: прижимается к краю и стоит, если не посреди перекрёстка */
export const sirenYieldAccel = (car) => {
  if (
    car.yl.run ||
    car.cp.cl ||
    car.gr.some((grant) => car.rt.indexOf(grant.Z[0]) <= car.rt.indexOf(car.cp) + 1 && car.cp.len - car.at < car.hl + 3)
  ) {
    return 99;
  }
  if (car.gr.length) {
    for (const grant of car.gr) {
      grant.cl.in.delete(car);
    }
    car.gr = [];
  }
  return abs(car.shT - car.sh) > 0.15 ? (3.2 - car.v) * 1.4 : -2.6;
};
