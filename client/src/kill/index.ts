import { rewardOf } from './reward.ts';
import { STYLE } from './style.ts';
import type { Kill } from './reward.ts';

export type KillMark = ReturnType<typeof startKillMark>;

const SHOWN = 2600;
const MOST = 6;
const SKULL = '<path fill-rule="evenodd" d="M29 1C13 1 3 11 3 25.500c0 5 1 8.500 2.500 11.500.8 1.600.5 3 .5 4.500 0 3 2 4.600 5 5.200l4 .8c1.300.3 2 1 2.200 2.300L18.500 60c.3 1.800 1.300 3 3 3h1.700v-7h2.600v7h2v-7h2.400v7h2v-7h2.600v7h1.700c1.700 0 2.700-1.200 3-3l1.300-10.200c.2-1.300.9-2 2.200-2.300l4-.8c3-.6 5-2.200 5-5.200 0-1.500-.3-2.900.5-4.500C54 34 55 30.500 55 25.500 55 11 45 1 29 1zM11 25.500l13.500 5c1.600.6 2 1.700 1.600 3.300-.8 3.500-3.400 6-7.600 6-5.200 0-8.500-3.500-8.500-9 0-2 .3-3.700 1-5.300zm36 0c.7 1.600 1 3.300 1 5.300 0 5.500-3.300 9-8.500 9-4.200 0-6.800-2.500-7.600-6-.4-1.600 0-2.700 1.600-3.300zM29 38l4.200 9.200c.4 1-.1 1.800-1.200 1.800-1.400 0-2-.8-3-2.300-1 1.500-1.600 2.300-3 2.300-1.100 0-1.600-.8-1.200-1.800z"/>';

/** Череп и очки внизу экрана, когда игрок кого-то убил. Убийства подряд встают в ряд, очки складываются. */
export const startKillMark = (play: (step: string) => void) => {
  document.head.append(Object.assign(document.createElement('style'), { textContent: STYLE }));
  const root = Object.assign(document.createElement('div'), { id: 'slain', innerHTML: '<div class="skulls"></div><b></b><p></p><small></small>' });
  root.setAttribute('role', 'status');
  document.body.append(root);
  const [skulls, total, title, details] = root.children as unknown as HTMLElement[];
  let points = 0;
  let timer: ReturnType<typeof setTimeout> | undefined;

  const begin = () => {
    points = 0;
    skulls.replaceChildren();
  };

  return {
    show(kill: Kill) {
      if (!root.classList.contains('on')) begin();
      const reward = rewardOf(kill);
      points += reward.points;
      const skull = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      skull.setAttribute('viewBox', '0 0 58 64');
      skull.innerHTML = SKULL;
      skull.classList.toggle('head', Boolean(kill.head));
      skulls.append(skull);
      while (skulls.children.length > MOST) skulls.firstChild!.remove();
      total.className = '';
      void total.offsetWidth;
      total.className = 'pop';
      total.textContent = `+${points}`;
      title.textContent = kill.name;
      details.textContent = reward.details;
      root.classList.add('on');
      clearTimeout(timer);
      timer = setTimeout(() => root.classList.remove('on'), SHOWN);
      play(kill.head ? 'killHead' : 'kill');
    },
  };
};
