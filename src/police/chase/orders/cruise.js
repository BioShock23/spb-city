import { clamp } from '../../../shared/math.js';
import { dodge, follow, speeds } from '../driver.js';
import { SEARCH_AFTER } from '../navigator.js';
import { obstaclesAround } from '../obstacles.js';

const STAND = 13;
const OFF_ROAD = 1.5;
const RESCAN = 0.15;

const topSpeed = (level) => 23 + level * 2.5;

const { abs, cos, hypot, max, min, sin, sqrt } = Math;

/** Езда по общему маршруту: объезд препятствий, скорость и место, где встать. */
export const createCruise = ({ game, state, units, navigator }) => {
  const chooseLane = (unit, points, { part }, dt) => {
    const { body } = unit;
    unit.scan -= dt;
    if (unit.scan <= 0) {
      unit.scan = RESCAN;
      const reach = 14 + abs(speeds(body).along) * 1.3;
      unit.lane = dodge(points, obstaclesAround(game, body), reach, part.clean, min(part.clean, part.width / 4), unit.offset);
    }
    unit.offset += clamp((unit.lane ?? 0) - unit.offset, -dt * 4, dt * 4);
  };

  const choosePace = (me, chasing) => {
    const calm = state.level ? topSpeed(state.level) : 9;
    if (chasing && me.driving) return max(calm, min(44, hypot(me.vx, me.vy) * 1.12 + 2));
    return state.unseen > SEARCH_AFTER ? min(calm, 13) : calm;
  };

  const carsAhead = (unit, from, left) => {
    const { roads, route } = navigator;
    return units.filter((other) => other !== unit && roads.distance(route, roads.nearest(other.body.x, other.body.y, 2) ?? from) < left).length;
  };

  /** Сколько метров ехать до остановки: у пешего игрока или гуськом у съезда, если он ушёл с дороги. */
  const roomToStop = (unit, from, me, away, chasing) => {
    if (!chasing) return Infinity;
    const { roads, route } = navigator;
    const left = roads.distance(route, from);
    if (!me.driving) return max(0, min(left, away) - STAND);
    return roads.outside(me.x, me.y, 1) > OFF_ROAD ? max(0, left - 2 - carsAhead(unit, from, left) * 7) : Infinity;
  };

  return (unit, me, away, chasing, dt) => {
    const { body } = unit;
    const { roads, route } = navigator;
    const from = roads.nearest(body.x, body.y, 2);
    if (!from) return null;
    const points = roads.path(route, from, [sin(body.yaw), cos(body.yaw)]);
    chooseLane(unit, points, from, dt);
    const stop = roomToStop(unit, from, me, away, chasing);
    return follow(body, points, unit.offset, min(choosePace(me, chasing), sqrt(2 * 6 * stop)));
  };
};
