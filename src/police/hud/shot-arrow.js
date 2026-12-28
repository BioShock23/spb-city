import { wrapAngle } from '../../shared/angles.js';

/** Дуга у прицела: показывает, откуда попали в игрока, и гаснет за секунду. */
export const createShotArrow = () => {
  const root = Object.assign(document.createElement('div'), { id: 'shotby', innerHTML: '<svg viewBox="0 0 220 220"><path d="M82 14a100 100 0 0 1 56 0"/></svg>' });
  let pain = 0;
  let source = null;
  return {
    root,
    struck: (from) => ([source, pain] = [from, 1]),
    show(player, dt) {
      pain = Math.max(0, pain - dt);
      root.style.opacity = Math.min(1, pain * 2).toFixed(2);
      if (pain) root.style.transform = `rotate(${wrapAngle(Math.atan2(source.x - player.x, source.y - player.y) - player.yaw).toFixed(3)}rad)`;
    },
  };
};
