import { clamp } from '../../../shared/math.ts';
import { between } from '../../../shared/random.ts';
import { speeds } from '../../../road/driver.ts';
import type { Order } from '../../../road/driver.ts';
import type { Unit } from '../fleet.ts';
import type { Quarry } from '../player-motion.ts';
import type { Roads } from '../../../road/roads.ts';

const ENGAGE = 38;
const PAUSE = 1.3;
const CONTACT = 5.2;
const BLOCK = 36;

const { abs, atan2, cos, hypot, max, sin } = Math;

/** Таран: целится туда, где игрок скоро окажется, а после удара ненадолго отстаёт. */
const ram = (roads: Roads, { body, rest }: Unit, me: Quarry, away: number): Order | null => {
  const chase = hypot(me.vx, me.vy);
  const { along } = speeds(body);
  const lead = clamp(away / max(8, abs(along)), 0, 0.9);
  const flank = rest > 0 ? -7 : 0.6;
  const aim = [me.x + me.vx * lead + sin(me.yaw!) * flank, me.y + me.vy * lead + cos(me.yaw!) * flank];
  if (!roads.straight([body.x, body.y], aim)) return null;
  const coming = along * (sin(body.yaw) * me.vx + cos(body.yaw) * me.vy) < 0;
  const speed = rest > 0 ? max(0, chase - 3) : coming ? 16 : chase + 7 + away * 0.25;
  return { aim, speed };
};

/** Перекрытие: встаёт поперёк улицы перед игроком. Кого объехали, тот идёт на таран. */
const block = (roads: Roads, unit: Unit, me: Quarry, away: number): Order | null => {
  const { body } = unit;
  const chase = hypot(me.vx, me.vy);
  const ahead = (body.x - me.x) * me.vx + (body.y - me.y) * me.vy > 0;
  if (!ahead || chase < 4) {
    if (away < BLOCK) unit.role = 'ram';
    return null;
  }
  if (away > BLOCK + chase * 1.3) return null;
  const { along: way } = roads.nearest(body.x, body.y, 1)!.part;
  const across = atan2(way[1], -way[0]);
  const yaw = cos(across - body.yaw) < 0 ? across + Math.PI : across;
  const turned = abs(sin(yaw - body.yaw)) < 0.2;
  return { aim: [me.x, me.y], speed: turned ? 0 : 5, yaw };
};

/** Приказ против едущего игрока. Null, если атаковать рано и надо ехать по маршруту. */
export const attack = (roads: Roads, unit: Unit, me: Quarry, away: number) => {
  if (away < CONTACT && unit.rest < -0.6) unit.rest = PAUSE * between(0.7, 1.4);
  if (unit.role === 'block') return block(roads, unit, me, away);
  return away < ENGAGE ? ram(roads, unit, me, away) : null;
};
