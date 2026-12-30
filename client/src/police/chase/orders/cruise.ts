import { clamp } from '../../../shared/math.ts';
import { dodge, follow, speeds } from '../../../road/driver.ts';
import { SEARCH_AFTER } from '../navigator.ts';
import { obstaclesAround } from '../obstacles.ts';
import type { Game } from '../../../engine/page/boot/startup/game-object.ts';
import type { WantedState } from '../../wanted.ts';
import type { Unit } from '../fleet.ts';
import type { Navigator } from '../navigator.ts';
import type { Quarry } from '../player-motion.ts';
import type { RoadSpot } from '../../../road/roads/nearby.ts';
import type { PathPoint, Route } from '../../../road/roads/route.ts';

const STAND = 13;
const OFF_ROAD = 1.5;
const RESCAN = 0.15;

const topSpeed = (level: number) => 23 + level * 2.5;

const { abs, cos, hypot, max, min, sin, sqrt } = Math;

export interface CruiseParts {
  game: Game;
  state: WantedState;
  units: Unit[];
  navigator: Navigator;
}

/** за кем едет машина, путь к нему и сколько до него метров */
export interface Pursuit {
  target: Quarry;
  route: Route;
  /** знает ли, где он сейчас */
  chasing: boolean;
  away: number;
}

/** Езда по маршруту к цели: объезд препятствий, скорость и место, где встать. */
export const createCruise = ({ game, state, units, navigator }: CruiseParts) => {
  const chooseLane = (unit: Unit, points: PathPoint[], { part }: RoadSpot, dt: number) => {
    const { body } = unit;
    unit.scan -= dt;
    if (unit.scan <= 0) {
      unit.scan = RESCAN;
      const reach = 14 + abs(speeds(body).along) * 1.3;
      unit.lane = dodge(points, obstaclesAround(game, body), reach, part.clean, min(part.clean, part.width / 4), unit.offset);
    }
    unit.offset += clamp((unit.lane ?? 0) - unit.offset, -dt * 4, dt * 4);
  };

  const choosePace = (me: Quarry, chasing: boolean) => {
    const calm = state.level || chasing ? topSpeed(max(1, state.level)) : 9;
    if (chasing && me.driving) return max(calm, min(44, hypot(me.vx, me.vy) * 1.12 + 2));
    return state.unseen > SEARCH_AFTER ? min(calm, 13) : calm;
  };

  const carsAhead = (unit: Unit, route: Route, from: RoadSpot, left: number) => {
    const { roads } = navigator;
    return units.filter((other) => other !== unit && roads.distance(route, roads.nearest(other.body.x, other.body.y, 2) ?? from) < left).length;
  };

  /** Сколько метров ехать до остановки: у пешего игрока или гуськом у съезда, если он ушёл с дороги. */
  const roomToStop = (unit: Unit, from: RoadSpot, { target: me, route, away, chasing }: Pursuit) => {
    if (!chasing) return Infinity;
    const { roads } = navigator;
    const left = roads.distance(route, from);
    if (!me.driving) return max(0, min(left, away) - STAND);
    return roads.outside(me.x, me.y, 1) > OFF_ROAD ? max(0, left - 2 - carsAhead(unit, route, from, left) * 7) : Infinity;
  };

  return (unit: Unit, pursuit: Pursuit, dt: number) => {
    const { body } = unit;
    const { target: me, route, chasing } = pursuit;
    const { roads } = navigator;
    const from = roads.nearest(body.x, body.y, 2);
    if (!from) return null;
    const points = roads.path(route, from, [sin(body.yaw), cos(body.yaw)]);
    chooseLane(unit, points, from, dt);
    const stop = roomToStop(unit, from, pursuit);
    return follow(body, points, unit.offset, min(choosePace(me, chasing), sqrt(2 * 6 * stop)));
  };
};
