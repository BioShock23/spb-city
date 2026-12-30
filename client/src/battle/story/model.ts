import { describeTable, plural } from './rules.ts';
import type { Round, Weapon } from '../../net/protocol.ts';
import type { Result } from '../round.ts';
import type { Table, WayBack } from './rules.ts';

export type ActionName = 'vote' | 'invite' | 'again' | 'watch' | 'previous' | 'next' | 'leave' | 'reload';

export interface ButtonModel {
  label: string;
  key?: string;
  main?: boolean;
  action: ActionName;
}

/** кто выбил игрока и из чего */
export interface Killer {
  name: string;
  weapon: Weapon;
}

export interface Stat {
  label: string;
  value?: string | number;
  rival?: Killer;
}

export interface Card {
  title?: string;
  big?: string;
  text?: string;
  stats?: Stat[];
  list: ButtonModel[];
}

export interface Hint {
  title?: string;
  big?: string;
  keys?: { names: string[]; label: string }[];
  /** пора действовать, подсказка выделена */
  hot?: boolean;
  /** падает с закрытым парашютом */
  falling?: boolean;
}

/** за кем смотрит игрок; many: можно выбрать другого */
interface Watched {
  name: string;
  health: number;
  many: boolean;
}

export interface WatchPanel extends Partial<Watched> {
  title: string;
  name: string;
  list: ButtonModel[];
}

export interface Gathering {
  note: string;
  list: ButtonModel[];
}

/** данные частей страницы, null: части сейчас нет */
export interface PageModel {
  table: Table | null;
  gather: Gathering | null;
  back: WayBack | null;
  hint: Hint | null;
  /** прыжок сейчас раскроет парашют */
  canGlide: boolean;
  watch: WatchPanel | null;
  card: Card | null;
}

/** всё, что известно о бое игроку */
export interface Facts {
  data: Round | null;
  result: Result | null;
  now: number;
  kills: number;
  /** имя победителя или пусто */
  winner: string;
  rival: Killer | null;
  cause: string;
  voted: boolean;
  invited: string;
  touch: boolean;
  /** высота над землёй под парапланом */
  above?: number;
  isOpen: boolean;
  canGlide?: boolean;
  /** уже прыгал из самолёта и клавишу знает */
  canJump?: boolean;
  back: WayBack | false;
  watched: Watched | null;
}

const AGAIN: ButtonModel = { label: 'Ещё раз', key: 'Enter', main: true, action: 'again' };
const LEAVE: ButtonModel = { label: 'В город', action: 'leave' };
const WATCH: ButtonModel = { label: 'Смотреть', key: 'Пробел', action: 'watch' };

const TROUBLES: Record<string, Card> = {
  offline: { big: 'Нет связи с сервером', text: 'Пробую снова. Как только получится, бой начнётся сам', list: [{ ...LEAVE, main: true }] },
  full: { big: 'Все места заняты', text: 'Пробую снова. Как только место освободится, бой начнётся сам', list: [{ ...LEAVE, main: true }] },
  outdated: { big: 'Вышла новая версия', text: 'Страница обновится сама, это займёт около минуты', list: [{ label: 'Обновить', key: 'Enter', main: true, action: 'reload' }, LEAVE] },
};

const statsOf = ({ kills, rival, cause }: Facts) => [
  { label: plural(kills, 'Убийство', 'Убийства', 'Убийств'), value: kills },
  rival ? { label: 'Кто выбил', rival } : cause ? { label: 'Что случилось', value: cause } : null,
].filter(Boolean) as Stat[];

const describeCard = (screen: string, facts: Facts): Card | null => {
  const { result, data, winner } = facts;
  if (TROUBLES[screen]) return TROUBLES[screen];
  const stats = statsOf(facts);
  const place = result && { title: `${result.place} место из ${data!.fighters}`, stats };
  if (screen === 'victory') return { ...place, big: 'Победа!', stats: stats.slice(0, 1), list: [AGAIN, LEAVE] };
  if (screen === 'over') return { stats, ...place, big: winner ? `Побеждает ${winner}` : 'Бой завершили досрочно', list: [AGAIN, LEAVE] };
  if (screen === 'defeat') return { title: 'Бой для тебя окончен', big: `${result!.place} место`, text: `из ${data!.fighters}`, stats, list: [AGAIN, WATCH, LEAVE] };
  return null;
};

const describeGathering = ({ data, voted, invited }: Facts): Gathering => ({
  note: !voted ? '' : data!.waiting ? `Ждём ещё ${data!.waiting}` : 'Все готовы',
  list: [
    voted ? { label: 'Отменить', key: 'Enter', action: 'vote' } : { label: 'Начать сейчас', key: 'Enter', main: true, action: 'vote' },
    { label: invited || 'Позвать друзей', key: 'I', action: 'invite' },
  ],
});

const PARACHUTE = { keys: [{ names: ['Пробел'], label: 'парашют' }] };
const TOO_LOW = 110;

/** Высота, а пока парашют закрыт, ещё и клавиша. На телефоне кнопка и так на экране. */
const describeAir = ({ touch, above, isOpen }: Facts): Hint => {
  const meters = Math.max(0, Math.round(above ?? 0));
  return { big: `${meters} м`, hot: !isOpen && meters < TOO_LOW, falling: !isOpen, ...(isOpen || touch ? {} : PARACHUTE) };
};

const describeHint = (screen: string, facts: Facts): Hint | null => {
  const { touch } = facts;
  if (screen === 'seek') return { title: 'Ищу бой' };
  if (screen === 'lost') return { title: 'Связь пропала, возвращаю в бой' };
  if (screen === 'plane') return touch || facts.canJump ? null : { keys: [{ names: ['Пробел'], label: 'прыгнуть' }] };
  if (screen === 'fight') return facts.canGlide && !touch ? PARACHUTE : null;
  return screen === 'air' ? describeAir(facts) : null;
};

const describeWatched = (watched: Watched | null) => (watched ? { title: 'Смотришь за', ...watched } : { title: 'Наблюдение', name: 'Никого не видно' });

/** Что показать на экране: данные для каждой части страницы или null, если её сейчас нет. */
export const describe = (screen: string, facts: Facts): PageModel => {
  const { watched, back } = facts;
  const offline = screen === 'seek' || screen === 'lost' || TROUBLES[screen];
  return {
    table: offline ? null : describeTable(screen, facts),
    gather: screen === 'gathering' ? describeGathering(facts) : null,
    back: (screen === 'fight' || screen === 'air') && back ? back : null,
    hint: describeHint(screen, facts),
    canGlide: Boolean(facts.canGlide),
    watch: screen === 'watch' ? { ...describeWatched(watched), list: [AGAIN, LEAVE] } : null,
    card: describeCard(screen, facts),
  };
};
