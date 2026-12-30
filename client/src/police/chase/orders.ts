import { IN_SIGHT } from './navigator.ts';
import { attack } from './orders/attack.ts';
import { createCruise } from './orders/cruise.ts';
import { playerMotion } from './player-motion.ts';
import { createTargets } from './targets.ts';
import type { Rival } from '../../net/peers.ts';
import type { Sight } from '../sight.ts';
import type { Order } from '../../road/driver.ts';
import type { Unit } from './fleet.ts';
import type { CruiseParts, Pursuit } from './orders/cruise.ts';

interface OrderParts extends CruiseParts {
  rivals: () => Rival[];
  sees: Sight['sees'];
}

export type Decide = ReturnType<typeof createOrders>;

/** Что делать машине в этом кадре: таранить, перекрыть дорогу или ехать по маршруту. */
export const createOrders = ({ game, state, units, navigator, rivals, sees }: OrderParts) => {
  const cruise = createCruise({ game, state, units, navigator });
  const targets = createTargets({ game, state, units, rivals, sees });

  /** За кем едет машина: target, маршрут к нему и знает ли она, где он сейчас. */
  const pursue = (unit: Unit, dt: number): Omit<Pursuit, 'away'> => {
    const rival = targets.pick(unit, dt);
    if (rival) return { target: { ...rival, driving: true }, route: navigator.routeTo(rival)!, chasing: true };
    return { target: playerMotion(game), route: navigator.route!, chasing: state.level > 0 && state.unseen < IN_SIGHT };
  };

  return (unit: Unit, dt: number): Order | null => {
    const pursuit = pursue(unit, dt);
    const { target: me, chasing } = pursuit;
    const away = Math.hypot(me.x - unit.body.x, me.y - unit.body.y);
    unit.rest -= dt;
    const order = chasing && me.driving ? attack(navigator.roads, unit, me, away) : null;
    return order ?? cruise(unit, { ...pursuit, away }, dt);
  };
};
