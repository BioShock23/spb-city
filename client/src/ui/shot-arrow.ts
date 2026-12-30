import { wrapAngle } from '../shared/angles.ts';
import { SCREENS } from './screens.ts';
import type { Viewer } from '../shared/map-place.ts';

interface Spot {
  x: number;
  y: number;
}

export type ShotArrow = ReturnType<typeof createShotArrow>;

export const SHOT_ARROW_STYLE = `#shotby{position:fixed;left:50%;top:50%;width:220px;height:220px;margin:-110px;pointer-events:none;opacity:0}
#shotby svg{display:block;width:100%;height:100%;fill:none;stroke:#ff4a32;stroke-width:7;stroke-linecap:round;filter:drop-shadow(0 0 3px rgba(0,0,0,.5))}
@media(pointer:coarse) and (max-height:500px){#shotby{width:130px;height:130px;margin:-65px}}
body:not(.play) #shotby,body:is(.menu,${SCREENS},.bare,.dead) #shotby{display:none}`;

/** Дуга у прицела: показывает, откуда попали в игрока, и гаснет за секунду. */
export const createShotArrow = () => {
  const root = Object.assign(document.createElement('div'), { id: 'shotby', innerHTML: '<svg viewBox="0 0 220 220"><path d="M82 14a100 100 0 0 1 56 0"/></svg>' });
  let pain = 0;
  let source: Spot | null = null;
  return {
    root,
    struck: (from: Spot) => ([source, pain] = [from, 1]),
    show(player: Viewer, dt: number) {
      pain = Math.max(0, pain - dt);
      root.style.opacity = Math.min(1, pain * 2).toFixed(2);
      if (pain) root.style.transform = `rotate(${wrapAngle(Math.atan2(source!.x - player.x, source!.y - player.y) - player.yaw).toFixed(3)}rad)`;
    },
  };
};
