// @ts-nocheck
const TOUCHING = 1.5;
const AROUND = 14;
const HORIZON = 220;

export const VIEW = 60;
export const EYES = 1.62;

export const createSight = (game, world) => {
  /** Нет ли между глазами на высоте height и целью домов. */
  const sees = (from, height: number, { x, y, eyes }, reach = VIEW) => {
    const [dx, dy, dz] = [x - from.x, eyes - 0.1 - height, -(y - from.y)];
    const length = Math.hypot(dx, dy, dz);
    if (length > reach) return false;
    if (length < TOUCHING) return true;
    return !world.trace([from.x, height, -from.y], [dx / length, dy / length, dz / length], length - 0.6, { people: false }).surface;
  };

  const seesPlayer = (from, height: number, reach) =>
    sees(from, height, { x: game.player.x, y: game.player.y, eyes: game.player.eyeHeight - (game.player.lowered ?? 0) }, reach);

  /** Видит ли игрок человека или машину в этой точке. */
  const onScreen = ({ x, y }, height: number) => {
    const { yaw } = game.player;
    const [dx, dy] = [x - game.player.x, y - game.player.y];
    const length = Math.hypot(dx, dy);
    return length < AROUND || ((dx * Math.sin(yaw) + dy * Math.cos(yaw)) / length > 0.45 && seesPlayer({ x, y }, height + EYES, HORIZON));
  };

  return { sees, seesPlayer, onScreen };
};
