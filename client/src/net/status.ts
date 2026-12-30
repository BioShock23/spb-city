import { switchClass, write } from '../shared/write.ts';
import type { Reason } from './protocol.ts';

interface Shown {
  /** сколько людей в игре вместе с самим игроком */
  people: number;
  ready: boolean;
  refused: Reason | null;
  /** связь уже была */
  once: boolean;
  kills: number;
}

const NEWS_TIME = 4000;

/** Кнопка под адресом: сколько людей в игре, кто вошёл и вышел, пропала ли связь. По ней открывается список игроков. */
export const createStatus = ({ battle = false } = {}) => {
  const line = Object.assign(document.createElement('button'), { id: 'online', hidden: true });
  const words = document.createElement('span');
  line.append(words, Object.assign(document.createElement('kbd'), { textContent: 'P' }));
  document.getElementById('pl')!.append(line);
  let news: { text: string; until: number } | null = null;
  const count = ({ people, kills }: { people: number; kills: number }) => {
    if (battle) return `Игроки: ${people}`;
    return people > 1 ? `В игре: ${people}${kills ? ` · убито: ${kills}` : ''}` : 'Пока ты здесь один';
  };
  return {
    line,
    tell: (text: string | null | undefined) => text && (news = { text, until: performance.now() + NEWS_TIME }),
    show({ people, ready, refused, once, kills }: Shown) {
      if (news && performance.now() > news.until) news = null;
      const trouble = refused === 'version' ? 'Обнови страницу, чтобы играть с другими' : refused === 'full' ? 'На сервере нет мест' : once && 'Нет связи с сервером';
      const text = ready ? news?.text ?? count({ people, kills }) : trouble || '';
      write(words, 'textContent', text);
      write(line, 'hidden', !text);
      switchClass(line, 'off', !ready);
    },
  };
};
