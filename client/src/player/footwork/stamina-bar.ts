import { SCREENS } from '../../ui/screens.ts';
import type { Stamina } from './stamina.ts';

const FULL = 0.995;
const STYLE = `#breath{width:148px;height:3px;margin:-4px 0 9px 24px;border-radius:2px;background:rgba(10,12,15,.55);overflow:hidden;opacity:0;transition:opacity .5s}
#breath.on{opacity:1;transition-duration:.1s}
#breath i{display:block;height:100%;border-radius:2px;background:#8fd0ff;transform-origin:0 50%}
#breath.tired i{background:#ffce54}
body:is(${SCREENS},.bare,.dead,.out) #breath{display:none}`;

/** Тонкая полоска сил под здоровьем. Пока силы полны, её не видно. */
export const createStaminaBar = () => {
  document.head.append(Object.assign(document.createElement('style'), { textContent: STYLE }));
  const bar = Object.assign(document.createElement('div'), { id: 'breath', innerHTML: '<i></i>' });
  bar.setAttribute('role', 'meter');
  bar.setAttribute('aria-label', 'Силы');
  const health = document.getElementById('hp');
  if (health) health.after(bar);
  else document.getElementById('pl')?.prepend(bar);

  return {
    show({ left, tired }: Pick<Stamina, 'left' | 'tired'>, visible: boolean) {
      bar.classList.toggle('on', visible && left < FULL);
      bar.classList.toggle('tired', tired);
      bar.setAttribute('aria-valuenow', Math.round(left * 100) as unknown as string);
      (bar.firstChild as HTMLElement).style.transform = `scaleX(${left.toFixed(3)})`;
    },
  };
};
