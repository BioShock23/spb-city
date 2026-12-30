import { clamp } from '../../shared/math.ts';
import { between } from '../../shared/random.ts';
import { drive, keepOnRoad, speeds } from '../../road/driver.ts';
import { HOT } from './reinforcements.ts';
import type { Game } from '../../engine/page/boot/startup/game-object.ts';
import type { Sight } from '../sight.ts';
import type { Wanted } from '../wanted.ts';
import type { Order } from '../../road/driver.ts';
import type { Fleet, PoliceCar, Unit } from './fleet.ts';
import type { Navigator } from './navigator.ts';
import type { Decide } from './orders.ts';
import type { Reinforcements } from './reinforcements.ts';

const WRECK = 17;
const GONE = 270;
const EYES = 1.9;
const LOOK = 110;
const CLOSE = 14;
const STUCK = 0.9;
const REVERSE = 1.4;

const { abs, hypot, max } = Math;

interface CrewParts {
  game: Game;
  wanted: Wanted;
  fleet: Fleet;
  reinforcements: Reinforcements;
  navigator: Navigator;
  decide: Decide;
  sees: Sight['seesPlayer'];
  onScreen: Sight['onScreen'];
}

/** Экипаж машины: следит за игроком, выполняет приказ, выбирается из затора и уезжает, когда не нужен. */
export const createCrew = ({ game, wanted, fleet, reinforcements, navigator, decide, sees, onScreen }: CrewParts) => {
  const { state } = wanted;
  const awayFromPlayer = ({ x, y }: { x: number; y: number }) => hypot(game.player.x - x, game.player.y - y);

  const look = (unit: Unit, dt: number) => {
    const { body } = unit;
    unit.watch -= dt;
    if (unit.watch > 0) return;
    unit.watch = between(0.25, 0.35);
    unit.sight = state.level > 0 && game.mode !== 'sub' && (awayFromPlayer(body) < CLOSE || sees(body, body.z + EYES, LOOK));
    if (unit.sight) wanted.seen({ x: game.player.x, y: game.player.y, height: game.player.g || 0 });
  };

  const noteIdle = (unit: Unit, dt: number) => {
    const { body, anchor } = unit;
    unit.idle += dt;
    if (hypot(body.x - anchor[0], body.y - anchor[1]) > 9) Object.assign(unit, { idle: 0, anchor: [body.x, body.y] });
  };

  const isNeedless = ({ body, idle, rival }: Unit) => {
    const away = awayFromPlayer(body);
    if (rival !== null) return away > GONE;
    const seen = away < 200 && onScreen(body, body.z);
    return away > GONE || (!seen && ((!state.level && away > 60) || (idle > 5 && away > 45) || (away > 170 && state.unseen > HOT)));
  };

  /** Застрявшая машина ненадолго сдаёт назад. */
  const escape = (unit: Unit, order: Order, dt: number) => {
    if (unit.back > 0) {
      unit.back -= dt;
      return { ...order, back: true };
    }
    const speed = abs(speeds(unit.body).along);
    unit.stuck = speed < 0.8 && order.speed > 2 ? unit.stuck + dt : max(0, unit.stuck - dt * 2);
    if (unit.stuck > STUCK) Object.assign(unit, { stuck: 0, back: REVERSE * between(0.8, 1.3) });
    return order;
  };

  const steer = (body: PoliceCar, order: Order, dt: number) => {
    const { push, lean, ...motion } = drive(body, order, dt);
    Object.assign(body, motion, { awake: true });
    Object.assign(body, keepOnRoad(body, (x, y) => navigator.roads.nearest(x, y), dt));
    body.bodySway[1] -= clamp(push, -9, 6) * 0.011 * dt * 60 * 0.12;
    body.bodySway[3] += clamp(lean, -9, 9) * 0.012 * dt * 60 * 0.12;
  };

  return {
    act(unit: Unit, dt: number) {
      const { body } = unit;
      if (!body.body) {
        fleet.forget(unit);
        return;
      }
      if (body.damage > WRECK) {
        reinforcements.replace();
        fleet.abandon(unit);
        return;
      }
      noteIdle(unit, dt);
      if (isNeedless(unit)) {
        fleet.remove(unit);
        return;
      }
      look(unit, dt);
      const order = navigator.route && decide(unit, dt);
      if (order) steer(body, escape(unit, order, dt), dt);
    },
  };
};
