import { HIGHEST } from '../wanted.ts';
import { switchClass } from '../../shared/write.ts';
import type { WantedState } from '../wanted.ts';

const STAR = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.300l2.950 6.250 6.750.9-4.950 4.700 1.250 6.750L12 17.600l-6 3.300 1.250-6.750L2.300 9.450l6.750-.9z"/></svg>';
const NOTICED = 3;

export const createStars = () => {
  const root = Object.assign(document.createElement('div'), { id: 'wanted', innerHTML: `<div>${STAR.repeat(HIGHEST)}</div>` });
  root.setAttribute('role', 'status');
  const stars = root.querySelectorAll('svg');
  let shown = 0;

  const light = (level: number) => {
    stars.forEach((star, i) => {
      star.classList.toggle('on', i < level);
      star.classList.toggle('new', i >= shown && i < level);
    });
    root.setAttribute('aria-label', level ? `Розыск: ${level} из ${HIGHEST}` : '');
    shown = level;
  };

  return {
    root,
    show({ level, unseen }: WantedState) {
      switchClass(root, 'on', level > 0);
      switchClass(root, 'lost', level > 0 && unseen > NOTICED);
      if (level !== shown) light(level);
    },
  };
};
