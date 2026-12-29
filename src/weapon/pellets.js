import { clamp } from '../shared/math.js';

const standing = (hits) => hits.filter(({ target }) => target && !target.body && target.kind !== 'player');

/** Люди, в которых попали, кроме уже упавших. */
export const struckMen = (hits) => new Set(standing(hits).map(({ target }) => target.man));

/** Дробь слабеет от full до none метров. Выживает тот, кому досталось меньше одной полной дробины. */
export const survivorsOf = (hits, [full, none]) => {
  const force = new Map();
  for (const { target, distance } of standing(hits))
    force.set(target.man, (force.get(target.man) ?? 0) + clamp((none - distance) / (none - full), 0, 1));
  return new Set([...force].filter(([, sum]) => sum < 1).map(([man]) => man));
};
