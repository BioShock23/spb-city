import { struckMen, survivorsOf } from './pellets.js';

/** Выпускает пули одного выстрела и отдаёт точки, куда они попали. */
export const createVolley = ({ people, world, witness }) => {
  const strike = ({ dir, ...hit }, weapon) => {
    const { target } = hit;
    if (!target) return world.impact(hit, dir, weapon);
    // Первая дробина уже могла уронить человека: остальные попадают в лежащего.
    const body = target.body ?? people.fallen.get(target.man);
    return world.impact({ ...hit, target: { ...target, body } }, dir, weapon);
  };

  return (weapon, from, directions) => {
    const hits = directions.map((dir) => ({ ...world.trace(from, dir, weapon.range), dir }));
    const survivors = weapon.falloff ? survivorsOf(hits, weapon.falloff) : new Set();
    const struck = struckMen(hits);
    if (struck.size) witness(struck, survivors);
    for (const hit of hits) {
      const { target } = hit;
      if (survivors.has(target?.man)) people.panic([target.x, 0, target.z]);
      else strike(hit, weapon);
    }
    return hits.map(({ point }) => point);
  };
};
