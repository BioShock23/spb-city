import { wrapAngle } from '../../shared/angles.ts';
import { clamp } from '../../shared/math.ts';
import { VIEW } from '../sight.ts';
import { TRAIL } from '../wanted.ts';
import type { Game } from '../../engine/page/boot/startup/game-object.ts';
import type { Field } from '../field.ts';
import type { Sight } from '../sight.ts';
import type { Prey } from '../suspect.ts';
import type { Wanted } from '../wanted.ts';
import type { Cop } from './cop.ts';
import type { Movement } from './movement.ts';
import type { Shooting } from './shooting.ts';

const RUN = 5.6;
const ADVANCE = 2.1;
const PATROL = 1.7;
export const REACTION = 0.8;
const OPEN_GROUND = 14;
const ON_THE_SPOT = 5;

interface BehaviorParts {
  game: Game;
  field: Field;
  sight: Sight;
  wanted: Wanted;
  movement: Movement;
  shooting: Shooting;
}

export const createBehavior = ({ game, field, sight, wanted, movement, shooting }: BehaviorParts) => ({
  fight(cop: Cop, target: Prey, distance: number, dt: number) {
    const { id, x, y, eyes } = target;
    const pace = distance > cop.prefer ? ADVANCE : 0;
    if (pace) movement.walk(cop, (!id && distance >= OPEN_GROUND && field.toward(cop.x, cop.y)) || [x, y], pace, dt);
    const turn = wrapAngle(Math.atan2(x - cop.x, y - cop.y) - cop.yaw);
    cop.yaw += turn * Math.min(1, dt * 9);
    Object.assign(cop, { aiming: true, pace, pitch: clamp((Math.atan2(eyes - 0.35 - cop.height - 1.42, distance) * 180) / Math.PI, -40, 55) });
    cop.ready += dt;
    cop.cooldown -= dt;
    if (cop.ready > REACTION && cop.cooldown <= 0 && Math.abs(turn) < 0.2) shooting.shoot(cop, target, distance);
  },

  /** Бежит туда, где игрока видели последний раз, и ходит вокруг этого места. */
  search(cop: Cop, dt: number) {
    const arrived = field.distance(cop.x, cop.y) < ON_THE_SPOT;
    if (arrived && (!cop.goal || Math.hypot(cop.goal[0] - cop.x, cop.goal[1] - cop.y) < 1.5 || cop.stuck > 1)) Object.assign(cop, { goal: field.sample(6, 22), stuck: 0 });
    if (!arrived && wanted.state.unseen < TRAIL) cop.goal = null;
    const target = cop.goal ?? field.toward(cop.x, cop.y);
    const pace = !target ? 0 : cop.goal ? PATROL : RUN;
    if (cop.goal && cop.stuck > 1.5) cop.goal = null;
    movement.stride(cop, target, pace, dt);
    cop.ready = Math.max(0, cop.ready - dt);
  },

  /** Уходит от игрока. Возвращает true, когда его можно убрать незаметно. */
  leave(cop: Cop, dt: number) {
    const [dx, dy] = [cop.x - game.player.x, cop.y - game.player.y];
    const length = Math.hypot(dx, dy) || 1;
    if (cop.stuck > 1) Object.assign(cop, { side: -cop.side, stuck: 0 });
    movement.stride(cop, [cop.x + (dx / length) * 5, cop.y + (dy / length) * 5], PATROL, dt);
    return length > VIEW || !sight.onScreen(cop, cop.height);
  },
});
