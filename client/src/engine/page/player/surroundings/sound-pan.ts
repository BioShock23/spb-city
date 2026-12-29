// @ts-nocheck
import { clamp } from '../../../shared/math/scalar.ts';
import { player } from '../placement.ts';

/** слева или справа от игрока звучит точка: от -1 до 1 */
export const soundPan = (x: number, y: number) => {
  const angle = Math.atan2(x - player.x, y - player.y) - player.yaw;
  return clamp(Math.sin(angle) * 0.8, -1, 1);
};
