const ON_FOOT = new Set(['walk', 'roof', 'top']);
const TOP_SPEED = 30;

/** Игрок глазами полиции: где он, как быстро движется и можно ли его преследовать. */
export const createSuspect = (game, health) => {
  const motion = { x: 0, y: 0, speed: 0 };
  return {
    motion,
    present: () => (ON_FOOT.has(game.mode) || game.mode === 'car') && !health.state.dead,
    /** В кого целиться: место, высота глаз и скорость. */
    target: () => ({ x: game.pl.x, y: game.pl.y, eyes: game.pl.y3, speed: motion.speed }),
    spot: () => ({ x: game.pl.x, y: game.pl.y, height: game.pl.g || 0 }),
    measure(dt) {
      const { x, y, yaw } = game.pl;
      const speed = Math.min(TOP_SPEED, Math.hypot(x - motion.x, y - motion.y) / dt);
      Object.assign(motion, { x, y, yaw, speed: motion.speed + (speed - motion.speed) * Math.min(1, dt * 5) });
    },
  };
};
