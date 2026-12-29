import { IN_SIGHT } from './navigator.js';
import { attack } from './orders/attack.js';
import { createCruise } from './orders/cruise.js';
import { playerMotion } from './player-motion.js';
import { createTargets } from './targets.js';

/** Что делать машине в этом кадре: таранить, перекрыть дорогу или ехать по маршруту. */
export const createOrders = ({ game, state, units, navigator, rivals, sees }) => {
  const cruise = createCruise({ game, state, units, navigator });
  const targets = createTargets({ game, state, units, rivals, sees });

  /** За кем едет машина: me, маршрут к нему и знает ли она, где он сейчас. */
  const pursue = (unit, dt) => {
    const rival = targets.pick(unit, dt);
    if (rival) return { me: { ...rival, driving: true }, route: navigator.routeTo(rival), chasing: true };
    return { me: playerMotion(game), route: navigator.route, chasing: state.level > 0 && state.unseen < IN_SIGHT };
  };

  return (unit, dt) => {
    const pursuit = pursue(unit, dt);
    const { me, chasing } = pursuit;
    const away = Math.hypot(me.x - unit.body.x, me.y - unit.body.y);
    unit.rest -= dt;
    const order = chasing && me.driving ? attack(navigator.roads, unit, me, away) : null;
    return order ?? cruise(unit, { ...pursuit, away }, dt);
  };
};
