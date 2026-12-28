import { IN_SIGHT } from './navigator.js';
import { attack } from './orders/attack.js';
import { createCruise } from './orders/cruise.js';
import { playerMotion } from './player-motion.js';

/** Что делать машине в этом кадре: таранить, перекрыть дорогу или ехать по маршруту. */
export const createOrders = ({ game, state, units, navigator }) => {
  const cruise = createCruise({ game, state, units, navigator });
  return (unit, dt) => {
    const me = playerMotion(game);
    const away = Math.hypot(me.x - unit.body.x, me.y - unit.body.y);
    const chasing = state.level > 0 && state.unseen < IN_SIGHT;
    unit.rest -= dt;
    const order = chasing && me.driving ? attack(navigator.roads, unit, me, away) : null;
    return order ?? cruise(unit, me, away, chasing, dt);
  };
};
