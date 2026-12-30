import { createGame } from './game.ts';
import { loadMenu } from './subjects/ui.ts';
import { loadTouch } from './subjects/touch.ts';
import { createWorld } from './world.ts';
import type { LogEntry } from './game.ts';
import type { Gun } from '../../src/weapon/index.ts';

/** захват курсора в браузере только для чтения, а тест ставит его сам */
type PointerPage = { pointerLockElement: Element | null };

export type Phone = Awaited<ReturnType<typeof createPhone>>;

const MENU_PAGE = `<canvas id="c"></canvas>
<div id="top">
  <div id="s"><input id="q"><div id="res"></div></div>
  <div class="g">
    <div id="mm"><button data-m="walk"></button><button data-m="boat"></button></div>
    <div id="mv"><button class="mb"></button><div class="mp"><button id="bfw"></button></div></div>
    <div id="ma"><button id="bmap"></button></div>
    <div id="mi"><div id="vol"><button id="bsnd"></button><input id="loud" type="range"></div><button id="bq"></button></div>
  </div>
</div>
<div id="hint"></div>
<button id="go"></button>`;

const TOUCH_PAGE = '<button id="hrn"></button><div id="joy" class="on"></div>';

const pressOn = (target: Element, code: string, props: KeyboardEventInit = {}) => {
  const event = new KeyboardEvent('keydown', { code, bubbles: true, cancelable: true, ...props });
  target.dispatchEvent(event);
  return event;
};

/** Рабочий стол с мышью: matchMedia из общего мира не знает pointer:fine, поэтому переопределяется здесь. */
export const createDesktop = async ({ mode = 'walk', hint = '', playing = true, mouse = true } = {}) => {
  const { clock, document, dom } = createWorld({ html: MENU_PAGE });
  window.matchMedia = (query) => ({ matches: query.includes('pointer:fine') && mouse }) as MediaQueryList;
  const find = (query: string) => document.querySelector(query) as HTMLElement;
  const cursor = { requests: 0, releases: 0 };
  (document as PointerPage).pointerLockElement = null;
  document.exitPointerLock = () => cursor.releases++;
  find('#c').requestPointerLock = () => {
    cursor.requests++;
    return Promise.reject(new Error('захват запрещён'));
  };
  find('#hint').textContent = hint;
  document.body.classList.toggle('play', playing);
  const { start } = await loadMenu();
  const game = createGame({ mode });
  const menu = start(game, clock);
  const wait = (ms?: number) => clock.frame(ms);
  return {
    game,
    menu,
    cursor,
    find,
    wait,
    body: document.body,
    isOpen: () => document.body.classList.contains('menu'),
    press: (code: string, props?: KeyboardEventInit) => pressOn(document.body, code, props),
    pressIn: (query: string, code: string, props?: KeyboardEventInit) => pressOn(find(query), code, props),
    click: (query: string) => find(query).dispatchEvent(new MouseEvent('click', { bubbles: true })),
    pointAt: (query: string) => find(query).dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, pointerType: 'mouse' })),
    captureCursor(element: Element | null) {
      (document as PointerPage).pointerLockElement = element;
      document.dispatchEvent(new Event('pointerlockchange'));
    },
    async changeHint(text: string) {
      find('#hint').textContent = text;
      await dom.happyDOM.waitUntilComplete();
    },
    keysIn: (query: string) => [...document.querySelectorAll(`${query} .keys kbd`)].map((key) => key.textContent),
  };
};

export const createPhone = async ({ touch = true, state = {}, ammo = {}, owned = ['pistol', 'rifle'] }: { touch?: boolean; state?: object; ammo?: object; owned?: string[] } = {}) => {
  const { clock, document } = createWorld({ html: TOUCH_PAGE, touch });
  const captured: number[] = [];
  HTMLElement.prototype.setPointerCapture = (id) => captured.push(id);
  const calls: LogEntry[] = [];
  const record = (name: string) => (...args: unknown[]) => void calls.push([name, ...args]);
  const weapon = {
    state: { name: 'rifle', aiming: false, trigger: false, reload: null, cooldown: -1, ...state },
    ammo: { pistol: { loaded: 12, reserve: 24 }, rifle: { loaded: 20, reserve: 60 }, ...ammo },
    weapons: { pistol: { capacity: 12 }, rifle: { capacity: 30 } },
    icons: { pistol: '<svg data-gun="pistol"></svg>', rifle: '<svg data-gun="rifle"></svg>' },
    owned: () => owned,
    usable: () => true,
    pull: record('pull'),
    release: record('release'),
    reload: () => record('reload')(),
    select: record('select'),
  };
  const { start } = await loadTouch();
  start({ weapon: weapon as unknown as Gun, look: record('look'), car: { nextView: () => record('nextView')() as unknown as number } }, clock);
  const button = (id: string) => document.getElementById(id) as HTMLElement;
  const send = (id: string, type: string, pointerId: number, clientX: number, clientY: number) => {
    const event = new PointerEvent(type, { bubbles: true, cancelable: true, pointerType: 'touch', pointerId, clientX, clientY });
    button(id).dispatchEvent(event);
    return event;
  };
  clock.frame();
  return {
    weapon,
    calls,
    captured,
    button,
    stick: button('joy'),
    body: document.body,
    named: (name: string) => calls.filter(([called]) => called === name),
    touch: (id: string, x = 0, y = 0, finger = 1) => send(id, 'pointerdown', finger, x, y),
    move: (id: string, x: number, y: number, finger = 1) => send(id, 'pointermove', finger, x, y),
    lift: (id: string, finger = 1, type = 'pointerup') => send(id, type, finger, 0, 0),
    frame: () => clock.frame(),
    frames: (count: number) => clock.frames(count),
    shown: () => ['fire', 'sight', 'load', 'swap'].filter((id) => button(id).classList.contains('on')),
  };
};
