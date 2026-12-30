import { damageOf, struckMen, survivorsOf } from './pellets.ts';
import type { People } from '../people/index.ts';
import type { Man, Target } from '../people/targets.ts';
import type { Ballistics, Hit } from '../world/ballistics.ts';
import type { Impact } from '../world/impacts.ts';
import type { Weapon } from './catalog.ts';

/** выстрелы и следы от них */
export interface World {
  trace: Ballistics['trace'];
  impact: Impact;
}

/** кто видел: в кого попали и кто из них остался на ногах */
export type Witness = (struck: Set<Man>, standing: Set<Man>) => void;

interface VolleyParts {
  people: Pick<People, 'tough' | 'fallen' | 'panic'>;
  world: World;
  witness: Witness;
}

/** Выпускает пули одного выстрела и отдаёт, куда они попали. */
export const createVolley = ({ people, world, witness }: VolleyParts) => {
  /** Кто из живучих пережил выстрел. */
  const outlive = (hits: Hit[], weapon: Weapon) => {
    const damage = damageOf(hits, weapon, (man) => people.tough.has(man));
    return new Set([...damage].filter(([man, amount]) => people.tough.get(man)!(amount)).map(([man]) => man));
  };

  const strike = ({ dir, ...hit }: Hit & { dir: number[] }, weapon: Weapon, grazed: boolean) => {
    const { target } = hit;
    if (!target) return world.impact(hit, dir, weapon);
    // Первая дробина уже могла уронить человека: остальные попадают в лежащего.
    const body = target.body ?? people.fallen.get(target.man!);
    return world.impact({ ...hit, target: { ...target, body, grazed } as Target }, dir, weapon);
  };

  return (weapon: Weapon, from: number[], directions: number[][]) => {
    const hits = directions.map((dir) => ({ ...world.trace(from, dir, weapon.range), dir }));
    const struck = struckMen(hits);
    const wounded = outlive(hits, weapon);
    const survivors = weapon.pellets ? survivorsOf(hits, weapon.falloff) : new Set<Man>();
    for (const man of struck) if (people.tough.has(man)) survivors.delete(man);
    if (struck.size) witness(struck, new Set([...survivors, ...wounded]));
    for (const hit of hits) {
      const { target } = hit;
      if (survivors.has(target?.man as Man)) people.panic([target!.x, 0, target!.z]);
      else strike(hit, weapon, wounded.has(target?.man as Man));
    }
    return hits;
  };
};
