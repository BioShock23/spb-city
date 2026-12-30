import { EYES } from '../sight.ts';
import { SEARCH_AFTER } from './navigator.ts';
import type { Game } from '../../engine/page/boot/startup/game-object.ts';
import type { Rival } from '../../net/peers.ts';
import type { Sight } from '../sight.ts';
import type { WantedState } from '../wanted.ts';
import type { Unit } from './fleet.ts';

const REACH = 120;
const LOOK_EVERY = 0.3;
/** Столько секунд машина помнит цель, которая скрылась за домом. */
const MEMORY = 4;
/** На столько метров новая цель должна быть выгоднее прежней. */
const HABIT = 15;
/** Каждая машина с той же целью делает её для остальных на столько метров дальше. */
const CROWD = 25;
/** Пешего окружают пешие полицейские, поэтому машины охотнее едут за теми, кто за рулём. */
const ON_FOOT = 40;

const { hypot } = Math;

interface TargetParts {
  game: Game;
  state: WantedState;
  units: Unit[];
  rivals: () => Rival[];
  sees: Sight['sees'];
}

/** за кем ехать, id null: свой игрок */
interface Option {
  id: number | null;
  away: number;
}

/** Делит полицейские машины между своим игроком и другими водителями в розыске. sees(from, height, target, reach). */
export const createTargets = ({ game, state, units, rivals, sees }: TargetParts) => {
  const cost = (unit: Unit, { id, away }: Option) => {
    const busy = units.filter((other) => other !== unit && other.rival === id).length;
    return away + busy * CROWD - (unit.rival === id ? HABIT : 0);
  };

  const suspect = ({ body }: Unit): Option[] => {
    if (!state.level || state.unseen >= SEARCH_AFTER) return [];
    return [{ id: null, away: hypot(game.player.x - body.x, game.player.y - body.y) + (game.mode === 'car' ? 0 : ON_FOOT) }];
  };

  const isNoticed = (unit: Unit, driver: Rival) => {
    const visible = sees(unit.body, unit.body.z + EYES, driver, REACH);
    if (driver.id !== unit.rival) return visible;
    unit.faded = visible ? 0 : unit.faded + LOOK_EVERY;
    return unit.faded < MEMORY;
  };

  const choose = (unit: Unit, drivers: Rival[]) => {
    const near = drivers
      .map((driver) => ({ id: driver.id, driver, away: hypot(driver.x - unit.body.x, driver.y - unit.body.y) }))
      .filter(({ driver, away }) => away < REACH && isNoticed(unit, driver));
    const options = [...near, ...suspect(unit)].map((option) => ({ id: option.id, cost: cost(unit, option) }));
    return options.sort((one, two) => one.cost - two.cost)[0]?.id ?? null;
  };

  return {
    /** Другой игрок, за которым гнаться, или null, если остаётся свой. */
    pick(unit: Unit, dt: number) {
      const drivers = rivals().filter(({ mode }) => mode === 'car');
      unit.search -= dt;
      if (!drivers.length) unit.rival = null;
      else if (unit.search <= 0) {
        const rival = choose(unit, drivers);
        Object.assign(unit, { search: LOOK_EVERY, rival, faded: rival === unit.rival ? unit.faded : 0 });
      }
      return drivers.find(({ id }) => id === unit.rival) ?? null;
    },
  };
};
