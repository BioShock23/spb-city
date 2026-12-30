import { write } from '../shared/write.ts';
import type { RosterGroup, RosterTable } from './roster.ts';

const KEY = 'KeyP';
/** Экраны, поверх которых списку не место. */
const COVERED = '.menu,.mapon,.gpon,.bare,.br-card,:has(#top.m)';
const LONG_LIST = 10;

const create = <Tag extends keyof HTMLElementTagNameMap>(tag: Tag, props: object, ...children: (Node | string)[]): HTMLElementTagNameMap[Tag] => {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...children);
  return node;
};

const drawGroup = ({ title, members }: RosterGroup, scored: boolean) => {
  const rows = members.map(({ name, own, out, kills }) =>
    create('li', { className: `${own ? 'own' : ''} ${out ? 'out' : ''}` }, create('span', {}, name), ...(own ? [create('small', {}, 'ты')] : []), ...(scored ? [create('b', {}, `${kills}`)] : [])));
  const head = create('h3', {}, title, create('small', {}, `${members.length}`), ...(scored ? [create('i', {}, 'убийства')] : []));
  return create('section', { className: members.length > LONG_LIST ? 'long' : '' }, head, create('ul', {}, ...rows));
};

/** Список игроков: открывается клавишей P или касанием строки с числом игроков, так же и закрывается. Игра под ним идёт дальше. */
export const createRosterPanel = (opener: HTMLElement) => {
  const root = create('div', { id: 'roster', hidden: true });
  document.body.append(root);
  let isOpen = false;
  let drawn = '';

  const canOpen = () => document.body.matches('.play') && !document.body.matches(`:is(${COVERED})`);
  const toggle = () => (isOpen = !isOpen && canOpen());

  addEventListener('keydown', (event) => {
    const { code, repeat, ctrlKey, metaKey, altKey, target } = event;
    if (code !== KEY || repeat || ctrlKey || metaKey || altKey || (target as Element).matches?.('input')) return;
    toggle();
  });
  opener.addEventListener('click', toggle);
  root.addEventListener('click', toggle);

  return {
    show(table: () => RosterTable, ready: boolean) {
      isOpen &&= ready && canOpen();
      write(root, 'hidden', !isOpen);
      if (!isOpen) return;
      const { groups, scored } = table();
      const next = JSON.stringify([groups, scored]);
      if (next === drawn) return;
      drawn = next;
      root.replaceChildren(...groups.map((group) => drawGroup(group, scored)));
    },
  };
};
