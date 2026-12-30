import type { Reason } from './protocol.ts';

interface Shown {
  online: number;
  ready: boolean;
  refused: Reason | null;
  /** связь уже была */
  once: boolean;
  kills: number;
}

const NEWS_TIME = 4000;

/** Строка под адресом: сколько людей в игре, кто вошёл и вышел, пропала ли связь. В бою числа показывает его таблица. */
export const createStatus = ({ battle = false } = {}) => {
  const line = Object.assign(document.createElement('div'), { id: 'online', hidden: true });
  document.getElementById('pl')!.append(line);
  let news: { text: string; until: number } | null = null;
  const count = ({ online, kills }: { online: number; kills: number }) => (online ? `В игре: ${online + 1}${kills ? ` · убито: ${kills}` : ''}` : 'Пока ты здесь один');
  return {
    tell: (text: string | null | undefined) => text && (news = { text, until: performance.now() + NEWS_TIME }),
    show({ online, ready, refused, once, kills }: Shown) {
      if (news && performance.now() > news.until) news = null;
      const trouble = refused === 'version' ? 'Обнови страницу, чтобы играть с другими' : refused === 'full' ? 'На сервере нет мест' : once && 'Нет связи с сервером';
      const text = ready ? news?.text ?? (battle ? '' : count({ online, kills })) : trouble || '';
      if (line.textContent !== text) line.textContent = text;
      line.hidden = !text;
      line.classList.toggle('off', !ready);
    },
  };
};
