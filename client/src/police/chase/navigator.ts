import { playerMotion } from './player-motion.ts';
import { createRoads } from '../../road/roads.ts';
import type { Game } from '../../engine/page/boot/startup/game-object.ts';
import type { Road } from '../../engine/shared/city/decode/roads-and-water.ts';
import type { WantedState } from '../wanted.ts';
import type { Roads } from '../../road/roads.ts';
import type { Route } from '../../road/roads/route.ts';

const REROUTE = 0.35;
const MOVED = 3;
const FORGET = 3;
const NARROWEST = 4;
const SEARCH = { every: 7, from: 30, to: 110 };

/** Столько секунд машины помнят, где видели игрока, потом ищут его наугад. */
export const SEARCH_AFTER = 5;
/** Пока игрока не видно меньше этого, машины знают, где он. */
export const IN_SIGHT = 1.5;

interface Spot {
  x: number;
  y: number;
}

/** путь к другому игроку: куда считали и через сколько секунд пересчитать */
interface Trail extends Spot {
  route: Route | null;
  left: number;
}

export type Navigator = ReturnType<typeof createNavigator>;

/** Куда ехать всем машинам: следит за картой улиц, выбирает цель и держит к ней общий маршрут. */
export const createNavigator = (game: Game, state: WantedState) => {
  let roads: Roads | null = null;
  let source: Road[] | null = null;
  let route: Route | null = null;
  let rerouted = 0;
  let led: Spot | null = null;
  let search: { spot: Spot | null; left: number } = { spot: null, left: 0 };
  const trails = new Map<number, Trail>();

  const learnRoads = () => {
    const list = game.roads();
    if (list === source) return;
    source = list;
    roads = createRoads(list.filter((road) => !game.shut(road) && road.w >= NARROWEST));
    route = null;
    trails.clear();
  };

  const wander = (dt: number) => {
    search.left -= dt;
    if (!search.spot || search.left <= 0) {
      const around = route && roads!.sample(route, SEARCH.from, SEARCH.to);
      search = { spot: around ? { x: around[0], y: around[1] } : search.spot ?? state.spot ?? playerMotion(game), left: SEARCH.every };
    }
    return search.spot!;
  };

  const chooseGoal = (dt: number) => {
    if (!state.level || state.unseen >= SEARCH_AFTER) return wander(dt);
    search.spot = null;
    return state.unseen < IN_SIGHT ? playerMotion(game) : state.spot!;
  };

  const plan = (dt: number) => {
    rerouted -= dt;
    const goal = chooseGoal(dt);
    if (route && (rerouted > 0 || Math.hypot(goal.x - led!.x, goal.y - led!.y) < MOVED)) return;
    route = roads!.lead(goal.x, goal.y);
    led = { x: goal.x, y: goal.y };
    rerouted = REROUTE;
  };

  const ageTrails = (dt: number) => {
    for (const [id, trail] of trails) {
      trail.left -= dt;
      if (trail.left < -FORGET) trails.delete(id);
    }
  };

  return {
    get roads() {
      return roads!;
    },
    get route() {
      return route;
    },
    /** Маршрут к другому игроку, общий для всех машин, которые за ним едут. */
    routeTo({ id, x, y }: Spot & { id: number }) {
      const trail = trails.get(id);
      if (trail && (trail.left > 0 || Math.hypot(x - trail.x, y - trail.y) < MOVED)) return trail.route;
      const fresh = { route: roads!.lead(x, y), x, y, left: REROUTE };
      trails.set(id, fresh);
      return fresh.route;
    },
    forget: () => (route = null),
    step(dt: number) {
      learnRoads();
      ageTrails(dt);
      plan(dt);
    },
  };
};
