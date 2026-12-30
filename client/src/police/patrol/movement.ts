import { wrapAngle } from '../../shared/angles.ts';
import type { Game } from '../../engine/page/boot/startup/game-object.ts';
import type { Field } from '../field.ts';
import type { Cop } from './cop.ts';

const TURNS = [0, 0.6, 1.2, -0.6, -1.2, 1.9];
const ELBOW = 0.35;
const APART = 1.6;

export type Movement = ReturnType<typeof createMovement>;

export const createMovement = (game: Pick<Game, 'collideWithParkedCars' | 'ground'>, field: Pick<Field, 'standable'>) => {
  /** Шагает к цели, обходя преграду поворотами. Возвращает направление шага. */
  const walk = (cop: Cop, target: number[], pace: number, dt: number) => {
    const [dx, dy] = [target[0] - cop.x, target[1] - cop.y];
    const heading = Math.atan2(dx, dy);
    const step = Math.min(pace * dt, Math.hypot(dx, dy));
    const reach = step + ELBOW;
    for (const turn of TURNS) {
      const way = heading + turn * cop.side;
      const [s, c] = [Math.sin(way), Math.cos(way)];
      if (!field.standable(cop.x + s * reach, cop.y + c * reach, cop.height)) continue;
      const [x, y] = game.collideWithParkedCars(cop.x, cop.y, cop.x + s * step, cop.y + c * step);
      const height = game.ground(x, y, cop.height + 1);
      if (height === null || !field.standable(x, y, cop.height)) continue;
      const moved = Math.hypot(x - cop.x, y - cop.y);
      cop.stuck = moved < step * 0.4 ? cop.stuck + dt : Math.max(0, cop.stuck - dt);
      Object.assign(cop, { x, y, height: cop.height + (height - cop.height) * Math.min(1, dt * 12) });
      return way;
    }
    cop.stuck += dt;
    return heading;
  };

  return {
    walk,
    stride(cop: Cop, target: number[] | null, pace: number, dt: number) {
      if (pace) cop.yaw += wrapAngle(walk(cop, target!, pace, dt) - cop.yaw) * Math.min(1, dt * 8);
      Object.assign(cop, { aiming: false, pace });
    },
    keepApart(cop: Cop, others: Cop[], dt: number) {
      for (const other of others) {
        const [dx, dy] = [cop.x - other.x, cop.y - other.y];
        const gap = Math.hypot(dx, dy);
        if (other === cop || gap > APART || gap < 0.01) continue;
        const [x, y] = [cop.x + (dx / gap) * dt, cop.y + (dy / gap) * dt];
        if (field.standable(x, y, cop.height)) Object.assign(cop, { x, y });
      }
    },
  };
};
