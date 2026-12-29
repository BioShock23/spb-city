// @ts-nocheck
import { damageOf, struckMen, survivorsOf } from './pellets.ts';

/** Выпускает пули одного выстрела и отдаёт, куда они попали. */
export const createVolley = ({ people, world, witness }) => {
  /** Кто из живучих пережил выстрел. */
  const outlive = (hits, weapon) => {
    const damage = damageOf(hits, weapon, (man) => people.tough.has(man));
    return new Set([...damage].filter(([man, amount]) => people.tough.get(man)(amount)).map(([man]) => man));
  };

  const strike = ({ dir, ...hit }, weapon, grazed: boolean) => {
    const { target } = hit;
    if (!target) return world.impact(hit, dir, weapon);
    // Первая дробина уже могла уронить человека: остальные попадают в лежащего.
    const body = target.body ?? people.fallen.get(target.man);
    return world.impact({ ...hit, target: { ...target, body, grazed } }, dir, weapon);
  };

  return (weapon, from, directions) => {
    const hits = directions.map((dir) => ({ ...world.trace(from, dir, weapon.range), dir }));
    const struck = struckMen(hits);
    const wounded = outlive(hits, weapon);
    const survivors = weapon.pellets ? survivorsOf(hits, weapon.falloff) : new Set();
    for (const man of struck) if (people.tough.has(man)) survivors.delete(man);
    if (struck.size) witness(struck, new Set([...survivors, ...wounded]));
    for (const hit of hits) {
      const { target } = hit;
      if (survivors.has(target?.man)) people.panic([target.x, 0, target.z]);
      else strike(hit, weapon, wounded.has(target?.man));
    }
    return hits;
  };
};
