// @ts-nocheck
const HEARD = 2.5;

/** прошла ли пуля мимо уха: 1 вплотную, 0 дальше двух с половиной метров или если она до игрока не долетела */
export const closenessOf = (from: number, to: number, ear) => {
  const way = to.map((value: number, i: number) => value - from[i]);
  const length2 = way.reduce((sum: number, value: number) => sum + value * value, 0);
  const share = way.reduce((sum: number, value: number, i: number) => sum + value * (ear[i] - from[i]), 0) / length2;
  if (!(share > 0.05 && share < 1)) return 0;
  const gap = Math.hypot(...way.map((value: number, i: number) => from[i] + value * share - ear[i]));
  return Math.max(0, 1 - gap / HEARD);
};
