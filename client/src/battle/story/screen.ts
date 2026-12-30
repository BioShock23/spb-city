import { ICONS } from '../../weapon/icons.ts';
import { button, createSlot, drawing, h } from './element.ts';
import { isCard } from './rules.ts';
import { STYLE } from './style.ts';
import type { WeaponName } from '../../weapon/catalog.ts';
import type { ActionName, ButtonModel, Card, Gathering, Hint, Killer, PageModel, Stat, WatchPanel } from './model.ts';
import type { Table } from './rules.ts';

const ARROW = '<svg viewBox="0 0 24 24"><path d="M12 2l8 18-8-4.500L4 20z"/></svg>';

const drawTable = ({ title, cells }: Table) => [
  title && h('h3', {}, title),
  h('div', { className: 'cells' }, ...cells.map(({ value, label, main, hot }) =>
    h('div', { className: `${main ? 'main' : ''} ${hot ? 'hot' : ''}` }, h('b', {}, `${value}`), h('span', {}, label)))),
];

const drawRival = ({ name, weapon }: Killer) => h('p', { className: 'rival' }, h('span', {}, name), ICONS[weapon as WeaponName] && drawing('gun', ICONS[weapon as WeaponName]));

const drawStat = ({ label, value, rival }: Stat) => h('div', { className: 'stat' }, h('span', {}, label), rival ? drawRival(rival) : h('b', {}, `${value}`));

/** Всё, что видно на странице во время боя. actions: что делают кнопки. */
export const createScreen = (actions: Record<ActionName, () => unknown>) => {
  document.head.append(h('style', { textContent: STYLE }));
  const buttons = (list: ButtonModel[] = []) => list.map(({ action, ...rest }) => button({ ...rest, press: actions[action] }));

  const top = h('div', { id: 'btop' });
  document.body.append(top);
  const [table, gather, news, back] = [
    createSlot('btable', drawTable),
    createSlot('bgather', ({ note, list }: Gathering) => [h('div', { className: 'row' }, ...buttons(list)), note && h('p', {}, note)]),
    createSlot('bnews', ({ text }: { text: string }) => [text]),
    createSlot('bback', ({ meters }: { meters: number }) => [drawing('arrow', ARROW), h('b', {}, 'Вернись в круг'), h('span', {}, `${meters} м`)]),
  ];
  top.append(table.root, gather.root, back.root, news.root);
  back.root.setAttribute('role', 'alert');

  const hint = createSlot('bhint', ({ keys = [], title, big }: Hint) => [
    big && h('b', {}, big),
    title && h('span', { className: 'title' }, title),
    keys.length > 0 && h('div', { className: 'pairs' }, ...keys.map(({ names, label }) => h('span', {}, ...names.map((name) => h('kbd', {}, name)), label))),
  ]);
  const watch = createSlot('bwatch', ({ title, name, health, many, list }: WatchPanel) => [
    h('div', { className: 'who' },
      many && button({ label: '‹', key: 'A', press: actions.previous }),
      h('div', {}, h('small', {}, title), h('b', {}, name), health !== undefined && h('i', { style: `--left:${health}%` })),
      many && button({ label: '›', key: 'D', press: actions.next })),
    h('div', { className: 'row' }, ...buttons(list)),
  ]);
  const card = createSlot('bcard', ({ title, big, text, stats = [], list }: Card) => [
    h('div', { className: 'sheet' },
      title && h('h3', {}, title),
      big && h('h2', {}, big),
      text && h('p', {}, text),
      stats.length > 0 && h('div', { className: 'stats' }, ...stats.map(drawStat)),
      h('div', { className: 'row' }, ...buttons(list))),
  ]);
  card.root.setAttribute('role', 'dialog');
  let shown = '';

  return {
    /** Имя экрана попадает в класс страницы: по нему стиль прячет лишнее. */
    enter(screen: string) {
      if (screen === shown) return;
      const { classList } = document.body;
      if (shown) classList.remove(`br-${shown}`);
      classList.add(`br-${screen}`);
      classList.toggle('br-card', isCard(screen));
      shown = screen;
    },
    show(model: PageModel) {
      table.show(model.table);
      gather.show(model.gather);
      news.show(model.news);
      back.show(model.back && { meters: model.back.meters });
      if (model.back) back.root.style.setProperty('--turn', `${model.back.turn}rad`);
      hint.show(model.hint);
      hint.root.classList.toggle('hot', Boolean(model.hint?.hot));
      document.body.classList.toggle('br-falling', Boolean(model.hint?.falling));
      document.body.classList.toggle('br-glide', model.canGlide);
      watch.show(model.watch);
      card.show(model.card);
    },
  };
};
