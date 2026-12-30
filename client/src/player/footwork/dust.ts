import type { Game } from '../../engine/page/boot/startup/game-object.ts';
import type { Vec3 } from '../../engine/shared/math/vec3.ts';

const RATE = 60;
const DUST = { size: 0.16, life: 0.7, gravity: 0.2, color: [0.42, 0.39, 0.34], alpha: 0.16 };
const SNOW = { size: 0.1, life: 0.6, gravity: 3, color: [0.86, 0.89, 0.95], alpha: 0.5 };

/** Пыль или снег из-под ног во время подката. */
export const createDust = (game: Pick<Game, 'player' | 'sharedUniforms' | 'particles'>) => {
  let owed = 0;
  return (dt: number, [vx, vy]: number[]) => {
    owed += dt * RATE;
    const count = Math.floor(owed);
    if (!count) return;
    owed -= count;
    const { x, y, g } = game.player;
    const speed = Math.hypot(vx, vy) || 1;
    const { size, life, gravity, color, alpha } = game.sharedUniforms.uWinter.value > 0.5 ? SNOW : DUST;
    game.particles?.emit(count, x + (vx / speed) * 0.7, g + 0.06, -(y + (vy / speed) * 0.7), vx * 0.3, 0.7, -vy * 0.3, 0.9, size, life, gravity, ...(color as Vec3), alpha);
  };
};
