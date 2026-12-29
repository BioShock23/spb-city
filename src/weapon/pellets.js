import { clamp } from '../shared/math.js';

const standing = (hits) => hits.filter(({ target }) => target && !target.body && target.kind !== 'player');

/** Люди, в которых попали, кроме уже упавших. */
export const struckMen = (hits) => new Set(standing(hits).map(({ target }) => target.man));

/** Дробь слабеет от full до none метров, пуля нет. */
const powerAt = (distance, [full, none] = [Infinity, Infinity]) => (distance <= full ? 1 : clamp((none - distance) / (none - full), 0, 1));

/** Сколько здоровья выстрел отнимает у каждого, кто падает не с первой пули. */
export const damageOf = (hits, { damage, falloff }, isTough) => {
  const sums = new Map();
  for (const { target, distance } of standing(hits))
    if (isTough(target.man)) sums.set(target.man, (sums.get(target.man) ?? 0) + damage * powerAt(distance, falloff));
  return sums;
};

/** Выживает тот, кому досталось меньше одной полной дробины. */
export const survivorsOf = (hits, falloff) => {
  const force = new Map();
  for (const { target, distance } of standing(hits))
    force.set(target.man, (force.get(target.man) ?? 0) + powerAt(distance, falloff));
  return new Set([...force].filter(([, sum]) => sum < 1).map(([man]) => man));
};
