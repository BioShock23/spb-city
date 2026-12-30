import { clamp } from '../shared/math.ts';
import { project } from '../shared/project.ts';
import { SCREENS } from './screens.ts';
import { EYES } from './sight.ts';
import { write } from '../shared/write.ts';
import type { Game } from '../engine/page/boot/startup/game-object.ts';
import type { Sight } from './sight.ts';

const LIMIT = 8;
const FAR = 60;
const LOOK_EVERY = 200;
const ABOVE = 1.95;
const FULL_SIZE = 12;

const STYLE = `#coplife{position:fixed;inset:0;overflow:hidden;pointer-events:none}
#coplife i{position:absolute;left:0;top:0;width:44px;height:5px;border-radius:3px;box-shadow:0 0 0 1px rgba(14,16,19,.6);background:linear-gradient(90deg,#ff6a4d var(--left),rgba(14,16,19,.55) var(--left));will-change:transform}
#coplife i[hidden]{display:none}
body:not(.play) #coplife,body:is(${SCREENS},.bare,.dead) #coplife,body:has(#top.m) #coplife{display:none}`;

/** полицейский, свой или чужой, над которым может быть полоска */
interface BarOwner {
  id: number;
  health: number;
  mode: string;
  x: number;
  y: number;
  height: number;
}

/** Полоски здоровья над ранеными полицейскими, своими и чужими. Сквозь дома не видны. */
export const createLifeBars = (game: Game, seesPlayer: Sight['seesPlayer']) => {
  const root = Object.assign(document.createElement('div'), { id: 'coplife' });
  const bars = Array.from({ length: LIMIT }, () => root.appendChild(Object.assign(document.createElement('i'), { hidden: true })));
  document.head.append(Object.assign(document.createElement('style'), { textContent: STYLE }));
  document.body.append(root);
  let looks = new Map<number, { now: number; seen: boolean }>();

  const inSight = (cop: BarOwner, now: number) => {
    const last = looks.get(cop.id);
    return last && now - last.now < LOOK_EVERY ? last : { now, seen: seesPlayer(cop, cop.height + EYES, FAR) };
  };

  return {
    show(cops: BarOwner[], now: number) {
      const wounded = cops.filter(({ health, mode }) => mode !== 'car' && health > 0 && health < 100);
      looks = new Map(wounded.map((cop) => [cop.id, inSight(cop, now)]));
      const visible = wounded.flatMap((cop) => {
        const at = looks.get(cop.id)!.seen && project(game.camera, [cop.x, cop.height + ABOVE, -cop.y]);
        return at ? [{ at, health: cop.health, distance: Math.hypot(cop.x - game.player.x, cop.y - game.player.y) }] : [];
      });
      visible.sort((one, two) => one.distance - two.distance);
      bars.forEach((bar, i) => {
        const cop = visible[i];
        write(bar, 'hidden', !cop);
        if (!cop) return;
        const [x, y] = cop.at;
        bar.style.setProperty('--left', `${cop.health}%`);
        bar.style.transform = `translate(${(x * innerWidth).toFixed(1)}px,${(y * innerHeight).toFixed(1)}px) translate(-50%,-100%) scale(${clamp(FULL_SIZE / cop.distance, 0.4, 1).toFixed(2)})`;
      });
    },
  };
};
