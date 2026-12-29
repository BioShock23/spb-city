// @ts-nocheck
import { IN_SIGHT } from './navigator.ts';
import { attack } from './orders/attack.ts';
import { createCruise } from './orders/cruise.ts';
import { playerMotion } from './player-motion.ts';
import { createTargets } from './targets.ts';

/** Что делать машине в этом кадре: таранить, перекрыть дорогу или ехать по маршруту. */
export const createOrders = ({ game, state, units, navigator, rivals, sees }) => {
  const cruise = createCruise({ game, state, units, navigator });
  const targets = createTargets({ game, state, units, rivals, sees });

  /** За кем едет машина: target, маршрут к нему и знает ли она, где он сейчас. */
  const pursue = (unit, dt: number) => {
    const rival = targets.pick(unit, dt);
    if (rival) return { target: { ...rival, driving: true }, route: navigator.routeTo(rival), chasing: true };
    return { target: playerMotion(game), route: navigator.route, chasing: state.level > 0 && state.unseen < IN_SIGHT };
  };

  return (unit, dt: number) => {
    const pursuit = pursue(unit, dt);
    const { target: me, chasing } = pursuit;
    const away = Math.hypot(me.x - unit.body.x, me.y - unit.body.y);
    unit.rest -= dt;
    const order = chasing && me.driving ? attack(navigator.roads, unit, me, away) : null;
    return order ?? cruise(unit, { ...pursuit, away }, dt);
  };
};
