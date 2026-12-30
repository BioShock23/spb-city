import { clamp } from '../../shared/math.ts';
import { describeLife } from './life.ts';
import { STYLE } from './style.ts';
import type { LifeState } from './life.ts';

const HEART = 'M12 21S3 15 3 8.700A4.900 4.900 0 0 1 12 6a4.900 4.900 0 0 1 9 2.700C21 15 12 21 12 21z';
const BAR = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${HEART}"/></svg><div><i></i><i></i></div>`;

const ACHE = 0.3;

const create = (id: string, html: string) => Object.assign(document.createElement('div'), { id, innerHTML: html });

const createBar = () => {
  const bar = create('hp', BAR);
  bar.setAttribute('role', 'meter');
  bar.setAttribute('aria-label', 'Здоровье');
  return bar;
};

/** Полоска здоровья, красные края при ранении и экран гибели. */
export const createScreen = () => {
  const bar = createBar();
  const wound = create('wound', '');
  const death = create('death', '<b>Вы погибли</b><span></span>');
  document.head.append(Object.assign(document.createElement('style'), { textContent: STYLE }));
  document.getElementById('pl')!.prepend(bar);
  document.getElementById('snap')!.after(wound);
  document.body.append(death);
  const levels = bar.querySelectorAll('i');
  let shock = 0;

  return {
    jolt(amount: number) {
      shock = clamp(shock + amount / 40, 0.35, 1);
    },
    ache() {
      shock = Math.max(shock, ACHE);
    },
    show(state: LifeState, dt: number) {
      shock *= Math.exp(-dt * 3.5);
      const { part, low, visible } = describeLife(state);
      bar.classList.toggle('on', visible);
      bar.classList.toggle('low', low);
      bar.setAttribute('aria-valuenow', Math.round(state.value) as unknown as string);
      for (const level of levels) level.style.transform = `scaleX(${part.toFixed(3)})`;
      wound.style.opacity = (state.out ? 0 : clamp((1 - part) * 0.9 + shock * 0.6, 0, 1)).toFixed(3);
      document.body.classList.toggle('dead', state.dead > 0);
      document.body.classList.toggle('out', state.out);
      if (state.dead) death.lastChild!.textContent = state.cause;
    },
  };
};
