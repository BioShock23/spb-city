import { EYES } from '../sight.ts';
import type { Rival } from '../../net/peers.ts';
import type { Sight } from '../sight.ts';
import type { Cop } from './cop.ts';

const LOOK_EVERY = 0.25;
/** На столько метров новая цель должна быть выгоднее прежней, чтобы полицейский на неё переключился. */
const HABIT = 3;
/** Каждый полицейский, занятый той же целью, делает её для остальных на столько метров дальше. */
const CROWD = 6;

interface RivalsParts {
  sight: Pick<Sight, 'sees'>;
  rivals: () => Rival[];
  alive: () => Cop[];
  range: number;
}

/** за кого взяться; без rival и с id null: свой игрок */
interface Option {
  id: number | null;
  rival?: Rival;
  away: number;
}

/** Делит полицейских между своим игроком и другими игроками в розыске. rivals() отдаёт список { id, x, y, eyes, speed }. */
export const createRivals = ({ sight, rivals, alive, range }: RivalsParts) => {
  const targetOf = (cop: Cop) => (cop.aiming ? cop.rival : undefined);

  const cost = (cop: Cop, id: number | null, away: number) => {
    const busy = alive().filter((other) => other !== cop && targetOf(other) === id).length;
    return away + busy * CROWD - (targetOf(cop) === id ? HABIT : 0);
  };

  const choose = (cop: Cop, suspectAway: number, present: Rival[]) => {
    const options = present
      .map((rival): Option => ({ id: rival.id, rival, away: Math.hypot(rival.x - cop.x, rival.y - cop.y) }))
      .concat({ id: null, away: suspectAway })
      .filter(({ away }) => away < range)
      .map((option) => ({ ...option, cost: cost(cop, option.id, option.away) }));
    options.sort((one, two) => one.cost - two.cost);
    return options.find(({ rival }) => !rival || sight.sees(cop, cop.height + EYES, rival, range))?.id ?? null;
  };

  return {
    /** Другой игрок, в которого стрелять, или null, если остаётся свой. До своего suspectAway метров, Infinity, если его не видно. */
    target(cop: Cop, suspectAway: number, dt: number) {
      const present = rivals();
      cop.scan -= dt;
      if (cop.scan <= 0) Object.assign(cop, { scan: LOOK_EVERY, rival: present.length ? choose(cop, suspectAway, present) : null });
      return present.find(({ id }) => id === cop.rival) ?? null;
    },
  };
};
