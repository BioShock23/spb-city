import { markPlace, toClip } from '../shared/clip.ts';
import { everyFrame } from '../shared/frame.ts';
import { createMapPlace, fillMark } from '../shared/map-place.ts';
import type { Game } from '../engine/page/boot/startup/game-object.ts';
import type { StandingCar } from '../engine/page/traffic/cars/car-record.ts';

export type CarFinder = ReturnType<typeof startCarFinder>;

const ROOF = 1.9;
const DOT = 8;
const MOST_ON_MAP = 3;
const HINT_TIME = 7000;
const COLOR = '#14171a';
/** Силуэт машины на миникарте, вид сбоку. */
const SIDE_VIEW = [[-15, 7], [-15, 0], [-10, -1], [-6, -8], [6, -8], [10, -1], [15, 0], [15, 7]];
const WHEELS = [-8, 8];
const WHEEL = 3;
const ICON = '<svg viewBox="0 0 24 24"><path d="M3 16.500v-4.700L5.500 11 8 6h8l2.500 5 2.500.8v4.700h-2a2.500 2.500 0 0 1-5 0h-4a2.500 2.500 0 0 1-5 0zM7.900 10.500h8.200L14.800 8H9.200z"/></svg>';
const STYLE = `#board,#carhint{position:fixed;z-index:2;left:50%;top:70%;transform:translate(-50%,-50%);display:flex;align-items:center;gap:10px;min-height:44px;padding:0 16px;border-radius:12px;background:rgba(14,16,19,.72);color:#fff;font:600 16px/1.2 system-ui,sans-serif;white-space:nowrap}
#board kbd{padding:4px 9px;border-radius:7px;background:#fff;color:#14171a;font:700 14px/1.2 system-ui,sans-serif}
#carmark{position:fixed;z-index:1;left:0;top:0;display:flex;flex-direction:column;align-items:center;gap:2px;color:#fff;font:600 13px/1 system-ui,sans-serif;text-shadow:0 1px 3px rgba(0,0,0,.8);pointer-events:none}
#carhint{pointer-events:none}#carhint svg{height:26px;fill:#ffce54}#carmark.hurry{color:#ffce54}#carmark svg{display:block;height:30px;fill:currentColor;filter:drop-shadow(0 1px 2px rgba(0,0,0,.7))}
@media(pointer:coarse){#carhint{display:none!important}#board{top:50%;background:#fff;color:#14171a}#board kbd{display:none}}
:is(#board,#carmark,#carhint)[hidden],:is(.bare,.mapon,.menu,.dead) :is(#board,#carmark,#carhint){display:none}`;

const createElement = (tag: string, id: string, innerHTML: string) => {
  const element = Object.assign(document.createElement(tag), { id, innerHTML, hidden: true });
  document.body.append(element);
  return element;
};

/**
 * Показывает, где стоит машина игрока, и предлагает сесть, когда он подошёл.
 * shared: машины общие, на миникарте все свободные поблизости, а метку на экране включает advise.
 */
export const startCarFinder = (game: Game, { shared = false } = {}) => {
  document.head.append(Object.assign(document.createElement('style'), { textContent: STYLE }));
  const board = createElement('button', 'board', '<kbd>Z</kbd><span>Сесть в машину</span>');
  const mark = createElement('div', 'carmark', `${ICON}<span></span>`);
  const hint = createElement('div', 'carhint', `${ICON}<span>До круга быстрее на машине</span>`);
  board.addEventListener('pointerdown', (event) => {
    event.preventDefault();
    event.stopPropagation();
    game.driveIn();
  });

  let advice = { reach: 0, hurry: false };
  let hurriedAt: number | null = null;
  const distanceTo = (car: StandingCar) => Math.hypot(car.x - game.player.x, car.y - game.player.y);

  const parked = () => (game.mode === 'car' ? null : game.playerCar.parkedCar);
  const onFoot = () => game.mode === 'walk';

  const onMap = (reach: number) => {
    if (shared) return game.fleet!.free.filter((car: StandingCar) => distanceTo(car) < reach).sort((a, b) => distanceTo(a) - distanceTo(b)).slice(0, MOST_ON_MAP);
    return parked() ? [parked()!] : [];
  };

  const showMark = (car: StandingCar) => {
    const [across, up] = markPlace(toClip(game.camera, [car.x, car.z + ROOF, -car.y]));
    mark.style.transform = `translate(${((across + 1) / 2) * innerWidth}px,${((1 - up) / 2) * innerHeight}px) translate(-50%,-100%)`;
    mark.classList.toggle('hurry', advice.hurry);
    mark.lastChild!.textContent = `${Math.round(distanceTo(car))} м`;
  };

  const isMarked = (car: StandingCar) => (shared ? distanceTo(car) < advice.reach : game.carMarked);

  /** Совет висит недолго и только когда есть на чём ехать. */
  const isHinted = (now: number) => {
    if (!advice.hurry) hurriedAt = null;
    else if (!mark.hidden) hurriedAt ??= now;
    return !mark.hidden && hurriedAt !== null && now - hurriedAt < HINT_TIME;
  };

  everyFrame((now: number) => {
    const car = parked();
    const near = Boolean(car) && game.canBoard();
    board.hidden = !near;
    mark.hidden = !car || near || !onFoot() || !isMarked(car!);
    hint.hidden = !isHinted(now);
    if (!mark.hidden) showMark(car!);
  });

  return {
    /** Общую машину показывать на экране не дальше reach метров, hurry: на ней сейчас быстрее. */
    advise: (next: { reach: number; hurry: boolean }) => (advice = next),
    drawMap(canvas: CanvasRenderingContext2D, scale: number, edge: number) {
      const place = createMapPlace(game.player, scale, edge);
      for (const car of onMap(edge / scale)) {
        const [x, y] = place(car);
        canvas.beginPath();
        if (shared) {
          SIDE_VIEW.forEach(([right, down], i) => canvas[i ? 'lineTo' : 'moveTo'](x + right, y + down));
          canvas.closePath();
          fillMark(canvas, COLOR);
          canvas.beginPath();
          for (const right of WHEELS) canvas.arc(x + right, y + 8, WHEEL, 0, Math.PI * 2);
        } else canvas.arc(x, y, DOT, 0, Math.PI * 2);
        fillMark(canvas, COLOR);
      }
    },
  };
};
