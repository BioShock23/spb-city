import { createCrew } from './crew.ts';
import { createFleet } from './fleet.ts';
import { createNavigator } from './navigator.ts';
import { createOrders } from './orders.ts';
import { createReinforcements } from './reinforcements.ts';
import { createSiren } from './siren.ts';
import type { Crash } from '../../car/crash.ts';
import type { Game } from '../../engine/page/boot/startup/game-object.ts';
import type { Rival } from '../../net/peers.ts';
import type { Sight } from '../sight.ts';
import type { Wanted } from '../wanted.ts';

export interface ChaseParts {
  game: Game;
  crash: Pick<Crash, 'bodies'>;
  /** видно ли отсюда своего игрока */
  sees: Sight['seesPlayer'];
  seesRival: Sight['sees'];
  onScreen: Sight['onScreen'];
  wanted: Wanted;
  rivals?: () => Rival[];
}

export type Chase = ReturnType<typeof createChase>;

/** Погоня на машинах: начинается, когда игрок в розыске и за рулём. По пути машины берутся и за других водителей в розыске, rivals. */
export const createChase = ({ game, crash, sees, seesRival, onScreen, wanted, rivals = () => [] }: ChaseParts) => {
  const { state } = wanted;
  const fleet = createFleet(game, crash);
  const { units } = fleet;
  const navigator = createNavigator(game, state);
  const reinforcements = createReinforcements({ game, state, fleet, navigator, onScreen });
  const decide = createOrders({ game, state, units, navigator, rivals, sees: seesRival });
  const crew = createCrew({ game, wanted, fleet, reinforcements, navigator, decide, sees, onScreen });
  const alarm = {
    get level() {
      return state.level || Number(units.some(({ rival }) => rival !== null));
    },
  };
  const siren = createSiren(game, alarm, units);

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
    step(dt: number) {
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
