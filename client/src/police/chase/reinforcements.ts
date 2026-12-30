import { between } from '../../shared/random.ts';
import { isFree } from './obstacles.ts';
import { playerMotion } from './player-motion.ts';
import type { Game } from '../../engine/page/boot/startup/game-object.ts';
import type { Vec2 } from '../../engine/shared/math/vec3.ts';
import type { Sight } from '../sight.ts';
import type { WantedState } from '../wanted.ts';
import type { Fleet } from './fleet.ts';
import type { Navigator } from './navigator.ts';

const CARS = [0, 2, 2, 3, 4, 5];
const FIRST = 1.5;
const REPLACEMENT = 7;
const CALLED = 9;
const TRIES = 10;
const PICKY_TRIES = 7;
const SPAWN = { near: 75, far: 190, hidden: 55, visible: 170 };
const BLOCKERS = 0.55;

/** Столько секунд после потери из виду к погоне ещё присоединяются машины. */
export const HOT = 4;

const { atan2, cos, hypot, max, min, sin } = Math;

interface ReinforcementParts {
  game: Game;
  state: WantedState;
  fleet: Fleet;
  navigator: Navigator;
  onScreen: Sight['onScreen'];
}

export type Reinforcements = ReturnType<typeof createReinforcements>;

/** Подмога: решает, когда прислать следующую машину, и ищет ей место вне поля зрения. */
export const createReinforcements = ({ game, state, fleet, navigator, onScreen }: ReinforcementParts) => {
  const { units } = fleet;
  let waiting = FIRST;
  let front = false;

  /** Место на своей полосе рядом с этой точкой, носом к цели. */
  const placeInLane = (point: Vec2) => {
    const { roads, route } = navigator;
    const from = roads.nearest(...point)!;
    const next = roads.path(route!, from, null, 30).find(({ place: [x, y] }) => hypot(x - from.place[0], y - from.place[1]) > 1);
    if (!next) return null;
    const yaw = atan2(next.place[0] - from.place[0], next.place[1] - from.place[1]);
    const side = min(from.part.clean, from.part.width / 4);
    return { x: from.place[0] + cos(yaw) * side, y: from.place[1] - sin(yaw) * side, yaw };
  };

  const spawn = () => {
    const me = playerMotion(game);
    const moving = hypot(me.vx, me.vy) > 3;
    for (let i = 0; i < TRIES; i++) {
      const point = navigator.roads.sample(navigator.route!, SPAWN.near, SPAWN.far);
      if (!point) return false;
      const place = placeInLane(point);
      if (!place) continue;
      const { x, y, yaw } = place;
      const [dx, dy] = [x - me.x, y - me.y];
      const away = hypot(dx, dy);
      const inFront = moving && dx * me.vx + dy * me.vy > 0;
      if (away < SPAWN.hidden || (moving && i < PICKY_TRIES && inFront !== front) || !isFree(game, x, y)) continue;
      if (away < SPAWN.visible && onScreen({ x, y }, 0)) continue;
      if (!fleet.enlist(x, y, yaw, inFront && Math.random() < BLOCKERS ? 'block' : 'ram')) continue;
      front = !front;
      return true;
    }
    return false;
  };

  return {
    restart: () => (waiting = FIRST),
    replace: () => (waiting = max(waiting, REPLACEMENT - state.level * 0.8)),
    step(dt: number) {
      if (!state.level || game.mode !== 'car') {
        waiting = max(waiting, FIRST);
        return;
      }
      waiting -= dt;
      if (waiting > 0 || !navigator.route || state.unseen > (units.length ? HOT : CALLED) || units.length >= CARS[state.level]) return;
      waiting = spawn() ? between(1, 2.2) : 0.3;
    },
  };
};
