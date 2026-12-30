import type { Game } from '../engine/page/boot/startup/game-object.ts';
import type { Health } from '../player/health.ts';
import type { Viewer } from '../shared/map-place.ts';
import type { LastSeen } from './wanted.ts';

const ON_FOOT = new Set(['walk', 'roof', 'top']);
const TOP_SPEED = 30;

/** в кого стреляет полиция; id есть только у другого игрока, eyes: высота глаз */
export interface Prey {
  id?: number;
  x: number;
  y: number;
  eyes: number;
  speed: number;
}

export type Suspect = ReturnType<typeof createSuspect>;

/** Игрок глазами полиции: где он, как быстро движется и можно ли его преследовать. */
export const createSuspect = (game: Game, health: Pick<Health, 'state'>) => {
  const motion = { x: 0, y: 0, speed: 0 } as Viewer & { speed: number };
  return {
    motion,
    present: () => (ON_FOOT.has(game.mode) || game.mode === 'car') && !health.state.dead,
    /** В кого целиться: место, высота глаз и скорость. */
    target: (): Prey => ({ x: game.player.x, y: game.player.y, eyes: game.player.eyeHeight - ((game.player as { lowered?: number }).lowered ?? 0), speed: motion.speed }),
    spot: (): LastSeen => ({ x: game.player.x, y: game.player.y, height: game.player.g || 0 }),
    measure(dt: number) {
      const { x, y, yaw } = game.player;
      const speed = Math.min(TOP_SPEED, Math.hypot(x - motion.x, y - motion.y) / dt);
      Object.assign(motion, { x, y, yaw, speed: motion.speed + (speed - motion.speed) * Math.min(1, dt * 5) });
    },
  };
};
