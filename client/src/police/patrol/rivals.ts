// @ts-nocheck
import { EYES } from '../sight.ts';

const LOOK_EVERY = 0.25;
/** На столько метров новая цель должна быть выгоднее прежней, чтобы полицейский на неё переключился. */
const HABIT = 3;
/** Каждый полицейский, занятый той же целью, делает её для остальных на столько метров дальше. */
const CROWD = 6;

/** Делит полицейских между своим игроком и другими игроками в розыске. rivals() отдаёт список { id, x, y, eyes, speed }. */
export const createRivals = ({ sight, rivals, alive, range }) => {
  const targetOf = (cop) => (cop.aiming ? cop.rival : undefined);

  const cost = (cop, id, away: number) => {
    const busy = alive().filter((other) => other !== cop && targetOf(other) === id).length;
    return away + busy * CROWD - (targetOf(cop) === id ? HABIT : 0);
  };

  const choose = (cop, suspectAway: number, present) => {
    const options = present
      .map((rival) => ({ id: rival.id, rival, away: Math.hypot(rival.x - cop.x, rival.y - cop.y) }))
      .concat({ id: null, away: suspectAway })
      .filter(({ away }) => away < range)
      .map((option) => ({ ...option, cost: cost(cop, option.id, option.away) }));
    options.sort((one, two) => one.cost - two.cost);
    return options.find(({ rival }) => !rival || sight.sees(cop, cop.height + EYES, rival, range))?.id ?? null;
  };

  return {
    /** Другой игрок, в которого стрелять, или null, если остаётся свой. До своего suspectAway метров, Infinity, если его не видно. */
    target(cop, suspectAway: number, dt: number) {
      const present = rivals();
      cop.scan -= dt;
      if (cop.scan <= 0) Object.assign(cop, { scan: LOOK_EVERY, rival: present.length ? choose(cop, suspectAway, present) : null });
      return present.find(({ id }) => id === cop.rival) ?? null;
    },
  };
};
