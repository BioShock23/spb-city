import { clamp } from '../../shared/math.js';
import { describeLife } from './life.js';
import { STYLE } from './style.js';

const HEART = 'M12 21S3 15 3 8.700A4.900 4.900 0 0 1 12 6a4.900 4.900 0 0 1 9 2.700C21 15 12 21 12 21z';
const BAR = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${HEART}"/></svg><div><i></i><i></i></div>`;

const create = (id, html) => Object.assign(document.createElement('div'), { id, innerHTML: html });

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
  document.getElementById('pl').prepend(bar);
  document.getElementById('snap').after(wound);
  document.body.append(death);
  const levels = bar.querySelectorAll('i');
  let shock = 0;

  return {
    jolt(amount) {
      shock = clamp(shock + amount / 40, 0.35, 1);
    },
    show(state, dt) {
      shock *= Math.exp(-dt * 3.5);
      const { part, low, visible } = describeLife(state);
      bar.classList.toggle('on', visible);
      bar.classList.toggle('low', low);
      bar.setAttribute('aria-valuenow', Math.round(state.value));
      for (const level of levels) level.style.transform = `scaleX(${part.toFixed(3)})`;
      wound.style.opacity = clamp((1 - part) * 0.9 + shock * 0.6, 0, 1).toFixed(3);
      document.body.classList.toggle('dead', state.dead > 0);
      if (state.dead) death.lastChild.textContent = state.cause;
    },
  };
};
