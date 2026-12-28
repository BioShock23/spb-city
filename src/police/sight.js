const TOUCHING = 1.5;
const AROUND = 14;
const HORIZON = 220;

export const VIEW = 60;
export const EYES = 1.62;

export const createSight = (game, world) => {
  const seesPlayer = (from, height, reach = VIEW) => {
    const { x, y, y3 } = game.pl;
    const [dx, dy, dz] = [x - from.x, y3 - 0.1 - height, -(y - from.y)];
    const length = Math.hypot(dx, dy, dz);
    if (length > reach) return false;
    if (length < TOUCHING) return true;
    return !world.trace([from.x, height, -from.y], [dx / length, dy / length, dz / length], length - 0.6, { people: false }).surface;
  };

  /** Видит ли игрок человека или машину в этой точке. */
  const onScreen = ({ x, y }, height) => {
    const { yaw } = game.pl;
    const [dx, dy] = [x - game.pl.x, y - game.pl.y];
    const length = Math.hypot(dx, dy);
    return length < AROUND || ((dx * Math.sin(yaw) + dy * Math.cos(yaw)) / length > 0.45 && seesPlayer({ x, y }, height + EYES, HORIZON));
  };

  return { seesPlayer, onScreen };
};
