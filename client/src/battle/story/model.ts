// @ts-nocheck
import { describeTable, plural } from './rules.ts';

const AGAIN = { label: 'Ещё раз', key: 'Enter', main: true, action: 'again' };
const LEAVE = { label: 'В город', action: 'leave' };
const WATCH = { label: 'Смотреть', key: 'Пробел', action: 'watch' };

const TROUBLES = {
  offline: { big: 'Нет связи с сервером', text: 'Пробую снова. Как только получится, бой начнётся сам', list: [{ ...LEAVE, main: true }] },
  full: { big: 'Все места заняты', text: 'Пробую снова. Как только место освободится, бой начнётся сам', list: [{ ...LEAVE, main: true }] },
  outdated: { big: 'Вышла новая версия', text: 'Обнови страницу, и можно в бой', list: [{ label: 'Обновить', key: 'Enter', main: true, action: 'reload' }, LEAVE] },
};

const statsOf = ({ result, rival, cause }) => [
  { label: plural(result.kills, 'Убийство', 'Убийства', 'Убийств'), value: result.kills },
  rival ? { label: 'Кто выбил', rival } : cause ? { label: 'Что случилось', value: cause } : null,
].filter(Boolean);

const describeCard = (screen: string, facts) => {
  const { result, data, winner } = facts;
  if (TROUBLES[screen]) return TROUBLES[screen];
  const place = result && { title: `${result.place} место из ${data.fighters}`, stats: statsOf(facts) };
  if (screen === 'victory') return { ...place, big: 'Победа!', stats: place.stats.slice(0, 1), list: [AGAIN, LEAVE] };
  if (screen === 'over') return { ...place, big: winner ? `Побеждает ${winner}` : 'Бой окончен', list: [AGAIN, LEAVE] };
  if (screen === 'defeat') return { title: 'Бой для тебя окончен', big: `${result.place} место`, text: `из ${data.fighters}`, stats: place.stats, list: [AGAIN, WATCH, LEAVE] };
  return null;
};

const describeGathering = ({ data, voted, invited }) => ({
  note: !voted ? 'Начнём раньше, когда будут готовы все' : data.waiting ? `Ждём ещё ${data.waiting}` : 'Все готовы',
  list: [
    voted ? { label: 'Отменить', key: 'Enter', action: 'vote' } : { label: 'Начать сейчас', key: 'Enter', main: true, action: 'vote' },
    { label: invited || 'Позвать друзей', key: 'I', action: 'invite' },
  ],
});

const describeRoof = ({ touch, canGlide, onRoof }) => {
  if (canGlide) return touch ? { title: 'Прыжок: раскрыть парашют' } : { keys: [{ names: ['Пробел'], label: 'раскрыть парашют' }] };
  if (!onRoof) return null;
  const key = touch ? 'прыжок' : 'пробел';
  return { title: `Спуститься: ${key}, в воздухе ещё раз ${key}` };
};

const TOO_LOW = 110;

const describeAir = ({ touch, above, fresh, isOpen }) => {
  const meters = Math.max(0, Math.round(above ?? 0));
  const [big, hot, act] = [`${meters} м`, !isOpen && meters < TOO_LOW, isOpen ? 'сложить парашют' : 'раскрыть парашют'];
  if (touch) return { big, hot, title: isOpen ? 'Сложить парашют' : 'Раскрыть парашют', falling: !isOpen };
  const steering = isOpen ? [{ names: ['W'], label: 'быстрее вниз' }, { names: ['S'], label: 'дальше' }] : [{ names: ['W'], label: 'лететь, куда смотришь' }];
  return { big, hot, falling: !isOpen, keys: [{ names: ['Пробел'], label: act }, ...(fresh ? [...steering, { names: ['A', 'D'], label: isOpen ? 'поворот' : 'вбок' }] : [])] };
};

const describeHint = (screen: string, facts) => {
  const { touch } = facts;
  if (screen === 'seek') return { title: 'Ищу бой' };
  if (screen === 'lost') return { title: 'Связь пропала, возвращаю в бой' };
  if (screen === 'plane') return touch ? { big: 'Прыгнуть' } : { keys: [{ names: ['Пробел'], label: 'прыгнуть' }] };
  if (screen === 'fight') return describeRoof(facts);
  return screen === 'air' ? describeAir(facts) : null;
};

const describeWatched = (watched) => (watched ? { title: 'Смотришь за', ...watched } : { title: 'Наблюдение', name: 'Никого не видно' });

/** Что показать на экране: данные для каждой части страницы или null, если её сейчас нет. */
export const describe = (screen: string, facts) => {
  const { watched, news, back } = facts;
  const offline = screen === 'seek' || screen === 'lost' || TROUBLES[screen];
  return {
    table: offline ? null : describeTable(screen, facts),
    gather: screen === 'gathering' ? describeGathering(facts) : null,
    news: (screen === 'fight' || screen === 'air' || screen === 'watch') && news ? { text: news } : null,
    back: (screen === 'fight' || screen === 'air') && back ? back : null,
    hint: describeHint(screen, facts),
    watch: screen === 'watch' ? { ...describeWatched(watched), list: [AGAIN, LEAVE] } : null,
    card: describeCard(screen, facts),
  };
};
