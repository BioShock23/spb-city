import { SCREENS } from '../../ui/screens.ts';
import { switchClass } from '../../shared/write.ts';

const STYLE = `#chill{position:fixed;inset:0;pointer-events:none;opacity:0;transition:opacity .9s;background:radial-gradient(ellipse at center,transparent 46%,rgba(60,150,235,.26) 78%,rgba(120,200,255,.5))}
#chill.on{opacity:1;animation:chill 3.6s ease-in-out infinite}
@keyframes chill{50%{opacity:.72}}
body:not(.play) #chill,body:is(${SCREENS},.bare) #chill{display:none}
@media(prefers-reduced-motion:reduce){#chill.on{animation:none}}`;

/** Голубоватая пелена по краям экрана, пока игрок снаружи круга. */
export const createChill = () => {
  const veil = Object.assign(document.createElement('div'), { id: 'chill' });
  document.head.append(Object.assign(document.createElement('style'), { textContent: STYLE }));
  document.getElementById('snap')!.after(veil);
  return { show: (cold: boolean) => switchClass(veil, 'on', cold) };
};
