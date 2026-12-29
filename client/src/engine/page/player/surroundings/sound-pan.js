import { clamp } from '../../../shared/math/scalar.js';
import { player } from '../placement.js';

/** слева или справа от игрока звучит точка: от -1 до 1 */
export const soundPan = (x, y) => {
  const angle = Math.atan2(x - player.x, y - player.y) - player.yaw;
  return clamp(Math.sin(angle) * 0.8, -1, 1);
};
