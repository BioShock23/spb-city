import { STYLE } from './style.ts';
import type { MenuKey } from './hints.ts';

export const find = <Found extends Element = HTMLElement>(query: string) => document.querySelector(query) as Found;

const create = (tag: string, props = {}, ...children: (Node | string)[]) => {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...children);
  return node;
};

export const renderKeys = (root: HTMLElement, items: MenuKey[]) => root.replaceChildren(...items.map(({ names, label }) =>
  create('span', {}, ...names.map((name) => create('kbd', { textContent: name })), label)));

/** Переносит поиск и кнопки движка в окно меню, рядом кладёт подсказку с клавишами. */
export const buildLayout = ([title, details]: string[]) => {
  const groups = find('#top .g');
  const legend = create('div', { className: 'keys' });
  const tips = create('div', { className: 'keys' });
  const more = create('button', { id: 'more', className: 'new' },
    create('kbd', { textContent: 'Tab' }),
    create('b', { textContent: title }),
    create('small', { textContent: details }));
  const tipsPanel = create('div', { id: 'tips' }, more, tips);
  groups.append(create('div', { className: 'last' }, find('#mv'), find('#ma')));
  const menu = create('div', { id: 'menu' }, create('div', { className: 'bar' }, find('#s'), find('#mi')), ...[find('#fresh')].filter(Boolean), groups, legend, ...[find('#credits')].filter(Boolean));
  document.body.append(create('style', { textContent: STYLE }), menu, tipsPanel);
  return { legend, tips, more };
};
