import { STYLE } from './style.js';

export const find = (query) => document.querySelector(query);

const create = (tag, props = {}, ...children) => {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...children);
  return node;
};

export const renderKeys = (root, items) => root.replaceChildren(...items.map(({ names, label }) =>
  create('span', {}, ...names.map((name) => create('kbd', { textContent: name })), label)));

/** Переносит поиск и кнопки движка в окно меню, рядом кладёт подсказку с клавишами. */
export const buildLayout = ({ battle = false } = {}) => {
  const groups = find('#top .g');
  const legend = create('div', { className: 'keys' });
  const tips = create('div', { className: 'keys' });
  const more = create('button', { id: 'more', className: 'new' },
    create('kbd', { textContent: 'Tab' }),
    create('b', { textContent: battle ? 'Меню' : 'Город в твоих руках' }),
    create('small', { textContent: battle ? 'карта, звук, выход в город' : 'катер, полёт, шторм, ночь' }));
  const tipsPanel = create('div', { id: 'tips' }, more, tips);
  groups.append(create('div', { className: 'last' }, find('#mv'), find('#ma')));
  const menu = create('div', { id: 'menu' }, create('div', { className: 'bar' }, find('#s'), find('#mi')), groups, legend);
  document.body.append(create('style', { textContent: STYLE }), menu, tipsPanel);
  return { legend, tips, more };
};
