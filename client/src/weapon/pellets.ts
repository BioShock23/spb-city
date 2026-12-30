import { clamp } from '../shared/math.ts';

import type { Man, Target } from '../people/targets.ts';
import type { Hit } from '../world/ballistics.ts';
import type { Weapon } from './catalog.ts';

type Struck = Pick<Hit, 'target' | 'distance'>;

interface DamagedHit {
  target: Target & { man: Man };
  distance: number;
}

const standing = (hits: Struck[]) => hits.filter(({ target }) => target && !target.body && target.kind !== 'player') as DamagedHit[];

/** Люди, в которых попали, кроме уже упавших. */
export const struckMen = (hits: Struck[]) => new Set(standing(hits).map(({ target }) => target.man));

/** Доля урона на этом расстоянии: полная до full метров, к far падает до least. */
export const powerAt = (distance: number, [full, far, least]: number[]) => least + (1 - least) * clamp((far - distance) / (far - full), 0, 1);

/** Сколько здоровья выстрел отнимает у каждого, кто падает не с первой пули. */
export const damageOf = (hits: Struck[], { damage, falloff }: Pick<Weapon, 'damage' | 'falloff'>, isTough: (man: Man) => boolean) => {
  const sums = new Map<Man, number>();
  for (const { target, distance } of standing(hits))
    if (isTough(target.man)) sums.set(target.man, (sums.get(target.man) ?? 0) + damage * powerAt(distance, falloff));
  return sums;
};

/** Выживает тот, кому досталось меньше одной полной дробины. */
export const survivorsOf = (hits: Struck[], falloff: number[]) => {
  const force = new Map<Man, number>();
  for (const { target, distance } of standing(hits))
    force.set(target.man, (force.get(target.man) ?? 0) + powerAt(distance, falloff));
  return new Set([...force].filter(([, sum]) => sum < 1).map(([man]) => man));
};
