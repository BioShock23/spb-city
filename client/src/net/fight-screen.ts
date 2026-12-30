import { ICONS } from '../weapon/icons.ts';

/** строка «кто кого и чем», own: про самого игрока */
interface Kill {
  killer: string;
  victim: string;
  weapon: string;
  own: boolean;
}

const LINES = 4;
const LINE_TIME = 6000;
const CROSS = '<path d="M5 5l7 7M29 5l-7 7M5 29l7-7M29 29l-7-7"/>';

/** Отметка попадания у прицела и строки «кто кого и чем». */
export const createFightScreen = () => {
  const mark = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  mark.id = 'hit';
  mark.setAttribute('viewBox', '0 0 34 34');
  mark.innerHTML = CROSS;
  const kills = Object.assign(document.createElement('div'), { id: 'kills' });
  document.body.append(mark, kills);
  let shown = 0;

  return {
    hit(deadly: boolean) {
      shown = deadly ? 1.6 : Math.max(shown, 1);
      if (deadly || shown <= 1) mark.classList.toggle('kill', deadly);
    },
    killed({ killer, victim, weapon, own }: Kill) {
      const line = document.createElement('div');
      line.classList.toggle('own', own);
      line.innerHTML = `<span></span>${(ICONS as Record<string, string>)[weapon] ?? ''}<span></span>`;
      const [left, right] = line.querySelectorAll('span');
      [left.textContent, right.textContent] = [killer, victim];
      kills.append(line);
      while (kills.children.length > LINES) kills.firstChild!.remove();
      setTimeout(() => line.remove(), LINE_TIME);
    },
    step(dt: number) {
      shown = Math.max(0, shown - dt * 4);
      mark.style.opacity = Math.min(1, shown).toFixed(2);
    },
  };
};
