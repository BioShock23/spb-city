import { drawParts } from '../bench/picture.ts';
import { ICONS } from '../icons.ts';
import { MEDKIT } from '../crates/grid.ts';
import { face } from '../offers.ts';
import { STYLE } from './style.ts';
import type { Vec2 } from '../../engine/shared/math/vec3.ts';
import type { Pictured } from '../bench/picture.ts';
import type { WeaponName } from '../catalog.ts';
import type { Thing } from '../offers.ts';
import type { Cell, Layout } from './layout.ts';

interface ShownTile {
  element: HTMLElement;
  cell: Cell;
  id: string | null;
}

const ICON = { width: 116, height: 46 };
const CLOSING = 200;
const CROSS = '<svg viewBox="0 0 24 24"><path d="M9 3h6v6h6v6h-6v6H9v-6H3V9h6z"/></svg>';
/** Клавиша и рюкзак со стрелкой внутрь: забрать всё. Полоса i заполняется, пока клавишу держат. */
const BUTTONS = {
  all: '<i></i><kbd>E</kbd><svg viewBox="0 0 24 24"><path d="M8 6V5a4 4 0 0 1 8 0v1a4 4 0 0 1 4 4v9a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-9a4 4 0 0 1 4-4zm2 0h4V5a2 2 0 0 0-4 0zm1 3v5H8.500l3.500 4 3.500-4H13V9z"/></svg>',
  close: '<svg viewBox="0 0 24 24"><path d="M6.400 5 12 10.600 17.600 5 19 6.400 13.400 12l5.600 5.600-1.400 1.400L12 13.400 6.400 19 5 17.600 10.600 12 5 6.400z"/></svg>',
};
const LABELS = { all: 'Забрать всё', close: 'Закрыть' };

const create = (tag: string, props = {}, ...children: Node[]) => {
  const element = Object.assign(document.createElement(tag), props);
  element.append(...children);
  return element;
};

/** Меню рюкзака: чёрная карточка с плитками. pictures(id) отдаёт деталь модуля для значка, onTouch: плитки коснулись пальцем. */
export const createSearchScreen = (pictures: Record<string, () => Pictured>, onTouch: (cell: Cell) => void) => {
  document.head.append(create('style', { textContent: STYLE }));
  const card = create('div', { className: 'card' });
  const root = create('div', { id: 'search', hidden: true }, card);
  document.body.append(root);
  const cursor = create('div', { className: 'cursor' });
  const drawn = new Map<string, HTMLCanvasElement | null>();
  let tiles: ShownTile[] = [];
  let hiding: ReturnType<typeof setTimeout> | undefined;

  const pictureOf = (id: string) => {
    if (!drawn.has(id)) drawn.set(id, drawParts([pictures[id]()], ICON)[0]);
    return drawn.get(id);
  };

  const fill = (element: HTMLElement, id: string) => {
    if (id === MEDKIT || id in ICONS) element.innerHTML = id === MEDKIT ? CROSS : ICONS[id as WeaponName];
    else element.replaceChildren(...[pictureOf(id)].filter((picture) => picture != null));
    element.append(create('span'));
  };

  const write = (element: HTMLElement, { offer }: Thing) => {
    const { title, note } = face(offer);
    const text = element.querySelector('span')!;
    if (text.dataset.text === title + note) return;
    text.dataset.text = title + note;
    text.replaceChildren(title, ...(note ? [create('em', { textContent: ` ${note}` })] : []));
  };

  root.addEventListener('pointerdown', (event) => {
    const touched = tiles.find(({ element }) => element.contains(event.target as Node));
    if (!touched) return;
    event.preventDefault();
    event.stopPropagation();
    onTouch(touched.cell);
  });

  return {
    open({ width, height, cells }: Layout, things: Thing[]) {
      clearTimeout(hiding);
      tiles = cells.map((cell) => {
        const id = cell.kind === 'thing' ? things[cell.index].id : null;
        const element = create('div', { className: `tile ${id === MEDKIT ? 'kit' : cell.kind}` });
        Object.assign(element.style, { left: `${cell.x}px`, top: `${cell.y}px`, width: `${cell.width}px`, height: `${cell.height}px` });
        if (id) fill(element, id);
        else {
          element.innerHTML = BUTTONS[cell.kind as keyof typeof BUTTONS];
          element.setAttribute('aria-label', LABELS[cell.kind as keyof typeof LABELS]);
        }
        return { element, cell, id };
      });
      Object.assign(card.style, { width: `${width}px`, height: `${height}px` });
      card.replaceChildren(...tiles.map(({ element }) => element), cursor);
      root.hidden = false;
      root.offsetWidth;
      root.classList.add('on');
      document.body.classList.add('searching');
    },
    close() {
      root.classList.remove('on');
      document.body.classList.remove('searching');
      hiding = setTimeout(() => (root.hidden = true), CLOSING);
    },
    place: (matrix: number[]) => (root.style.transform = `matrix3d(${matrix.map((value) => value.toFixed(8)).join()})`),
    /** held: какая доля удержания клавиши прошла, от 0 до 1. */
    show({ pointer, near, things, held }: { pointer: number[]; near: Cell | null; things: Thing[]; held: number }) {
      card.style.setProperty('--held', held.toFixed(3));
      const [x, y] = pointer as Vec2;
      cursor.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`;
      for (const { element, cell, id } of tiles) {
        const thing = id && things.find((one) => one.id === id);
        element.classList.toggle('near', near === cell);
        element.classList.toggle('gone', Boolean(id && !thing));
        if (thing) write(element, thing);
      }
    },
  };
};
