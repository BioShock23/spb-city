import { createCrew } from './crew.js';
import { createFleet } from './fleet.js';
import { createNavigator } from './navigator.js';
import { createOrders } from './orders.js';
import { createReinforcements } from './reinforcements.js';
import { createSiren } from './siren.js';

/** Погоня на машинах: начинается, когда игрок в розыске и за рулём. */
export const createChase = ({ game, crash, sees, onScreen, wanted }) => {
  const { state } = wanted;
  const fleet = createFleet(game, crash);
  const { units } = fleet;
  const navigator = createNavigator(game, state);
  const reinforcements = createReinforcements({ game, state, fleet, navigator, onScreen });
  const decide = createOrders({ game, state, units, navigator });
  const crew = createCrew({ game, wanted, fleet, reinforcements, navigator, decide, sees, onScreen });
  const siren = createSiren(game, state, units);

  return {
    units,
    get active() {
      return units.length > 0;
    },
    get roads() {
      return navigator.roads;
    },
    dismiss() {
      fleet.removeAll();
      reinforcements.restart();
    },
    hold: fleet.freeze,
    step(dt) {
      fleet.unfreeze();
      if (!units.length && (!state.level || game.mode !== 'car')) {
        navigator.forget();
        reinforcements.restart();
        return;
      }
      navigator.step(dt);
      reinforcements.step(dt);
      for (const unit of [...units]) crew.act(unit, dt);
      siren.step(dt);
    },
    lights: siren.lights,
  };
};
