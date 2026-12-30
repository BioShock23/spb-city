import { Window } from 'happy-dom';

export type World = ReturnType<typeof createWorld>;
export type WorldClock = World['clock'];

const FROM_DOM = ['document', 'Node', 'Element', 'HTMLElement', 'Event', 'KeyboardEvent', 'MouseEvent', 'PointerEvent', 'WheelEvent', 'MutationObserver'];
const FRAME = 1000 / 60;

const put = (name: string, value: unknown) => Object.defineProperty(globalThis, name, { value, configurable: true, writable: true });

/** Повторяемая случайность: одинаковое зерно даёт одинаковую последовательность. */
export const createRandom = (seed = 1) => {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let value = Math.imul(state ^ (state >>> 15), state | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
};

type Timer = { callback: () => void; at: number; repeat: number | null };
type FrameCallback = (now: number) => void;

const createClock = () => {
  let [now, next] = [0, 1];
  let frames: FrameCallback[] = [];
  const timers = new Map<number, Timer>();
  const later = (callback: () => void, wait = 0, repeat: number | null = null) => {
    timers.set(next, { callback, at: now + wait, repeat });
    return next++;
  };
  const fire = () => {
    for (const [id, timer] of [...timers].sort(([, a], [, b]) => a.at - b.at)) {
      if (timer.at > now || !timers.has(id)) continue;
      if (timer.repeat === null) timers.delete(id);
      else timer.at = now + timer.repeat;
      timer.callback();
    }
  };
  return {
    now: () => now,
    requestFrame: (callback: FrameCallback) => frames.push(callback),
    setTimeout: (callback: () => void, wait?: number) => later(callback, wait),
    setInterval: (callback: () => void, wait: number) => later(callback, wait, wait),
    clear: (id: number) => timers.delete(id),
    /** Один кадр: сначала сработавшие таймеры, потом колбэки requestAnimationFrame. */
    frame(ms = FRAME) {
      now += ms;
      fire();
      const due = frames;
      frames = [];
      for (const callback of due) callback(now);
    },
    frames(count: number, ms = FRAME) {
      for (let i = 0; i < count; i++) this.frame(ms);
    },
  };
};

/** Подменяет браузер в глобальной области: время идёт только по clock.frame(), случайность повторяема. */
export const createWorld = ({ seed = 1, html = '', width = 1280, height = 720, touch = false } = {}) => {
  const dom = new Window({ width, height });
  dom.document.body.innerHTML = html;
  const clock = createClock();
  put('window', globalThis);
  for (const name of FROM_DOM) put(name, (dom as unknown as Record<string, unknown>)[name]);
  for (const name of ['addEventListener', 'removeEventListener', 'dispatchEvent']) put(name, (dom as unknown as Record<string, () => void>)[name].bind(dom));
  put('matchMedia', (query: string) => ({ matches: query.includes('pointer:coarse') ? touch : false, addEventListener() {} }));
  put('innerWidth', width);
  put('innerHeight', height);
  put('devicePixelRatio', 1);
  put('performance', { now: clock.now });
  put('requestAnimationFrame', clock.requestFrame);
  put('setTimeout', clock.setTimeout);
  put('setInterval', clock.setInterval);
  put('clearTimeout', clock.clear);
  put('clearInterval', clock.clear);
  Math.random = createRandom(seed);
  return { dom, clock, document: dom.document as unknown as Document };
};
