import { markPlace, toClip } from '../shared/clip.js';
import { everyFrame } from '../shared/frame.js';
import { createMapPlace, fillMark } from '../shared/map-place.js';

const ROOF = 1.9;
const DOT = 8;
const COLOR = '#14171a';
const ICON = '<svg viewBox="0 0 24 24"><path d="M3 16.500v-4.700L5.500 11 8 6h8l2.500 5 2.500.8v4.700h-2a2.500 2.500 0 0 1-5 0h-4a2.500 2.500 0 0 1-5 0zM7.900 10.500h8.200L14.800 8H9.200z"/></svg>';
const STYLE = `#board{position:fixed;z-index:2;left:50%;top:70%;transform:translate(-50%,-50%);display:flex;align-items:center;gap:10px;min-height:44px;padding:0 16px;border-radius:12px;background:rgba(14,16,19,.72);color:#fff;font:600 16px/1.2 system-ui,sans-serif;white-space:nowrap}
#board kbd{padding:4px 9px;border-radius:7px;background:#fff;color:#14171a;font:700 14px/1.2 system-ui,sans-serif}
#carmark{position:fixed;z-index:1;left:0;top:0;display:flex;flex-direction:column;align-items:center;gap:2px;color:#fff;font:600 13px/1 system-ui,sans-serif;text-shadow:0 1px 3px rgba(0,0,0,.8);pointer-events:none}
#carmark svg{display:block;height:30px;fill:currentColor;filter:drop-shadow(0 1px 2px rgba(0,0,0,.7))}
@media(pointer:coarse){#board{top:50%;background:#fff;color:#14171a}#board kbd{display:none}}
:is(#board,#carmark)[hidden],:is(.bare,.mapon,.menu,.dead) :is(#board,#carmark){display:none}`;

const createElement = (tag, id, innerHTML) => {
  const element = Object.assign(document.createElement(tag), { id, innerHTML, hidden: true });
  document.body.append(element);
  return element;
};

/**
 * Показывает, где стоит машина игрока, и предлагает сесть, когда он подошёл.
 * shared: машины общие, на миникарте все свободные поблизости, а метки на экране нет.
 */
export const startCarFinder = (game, { shared = false } = {}) => {
  document.head.append(Object.assign(document.createElement('style'), { textContent: STYLE }));
  const board = createElement('button', 'board', '<kbd>Z</kbd><span>Сесть в машину</span>');
  const mark = createElement('div', 'carmark', `${ICON}<span></span>`);
  board.addEventListener('pointerdown', (event) => {
    event.preventDefault();
    event.stopPropagation();
    game.driveIn();
  });

  const parked = () => (game.mode === 'car' ? null : game.playerCar.parkedCar);
  const onFoot = () => game.mode === 'walk';

  const onMap = (reach) => {
    if (shared) return game.fleet.free.filter((car) => Math.hypot(car.x - game.player.x, car.y - game.player.y) < reach);
    return parked() ? [parked()] : [];
  };

  const showMark = (car) => {
    const [across, up] = markPlace(toClip(game.camera, [car.x, car.z + ROOF, -car.y]));
    mark.style.transform = `translate(${((across + 1) / 2) * innerWidth}px,${((1 - up) / 2) * innerHeight}px) translate(-50%,-100%)`;
    mark.lastChild.textContent = `${Math.round(Math.hypot(car.x - game.player.x, car.y - game.player.y))} м`;
  };

  everyFrame(() => {
    const car = parked();
    const near = Boolean(car) && game.canBoard();
    board.hidden = !near;
    mark.hidden = shared || !car || near || !onFoot() || !game.carMarked;
    if (!mark.hidden) showMark(car);
  });

  return {
    drawMap(canvas, scale, edge) {
      const place = createMapPlace(game.player, scale, edge);
      for (const car of onMap(edge / scale)) {
        const [x, y] = place(car);
        canvas.beginPath();
        canvas.arc(x, y, DOT, 0, Math.PI * 2);
        fillMark(canvas, COLOR);
      }
    },
  };
};
