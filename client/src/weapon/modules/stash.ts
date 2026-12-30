import { chance } from '../crates/grid.ts';
import { RACKS } from './catalog.ts';
import type { WeaponName } from '../catalog.ts';
import type { Module } from '../../net/protocol.ts';
import type { Cell } from '../crates/grid.ts';

/** options: какие модули крестовины открывает находка, на разном оружии они называются по-разному. title: подпись плитки, take: что написать у ящика */
interface FindKind {
  title: string;
  take: string;
  options: string[];
}

export const FINDS = {
  dot: { title: 'Коллиматор', take: 'коллиматор', options: ['collimator', 'reflex'] },
  holographic: { title: 'Голографический', take: 'голографический прицел', options: ['holographic'] },
  magnifier: { title: 'Оптика ×3', take: 'оптику ×3', options: ['magnifier'] },
  scope: { title: 'Снайперский', take: 'снайперский прицел', options: ['scope', 'heavyScope'] },
  suppressor: { title: 'Глушитель', take: 'глушитель', options: ['suppressor'] },
  compensator: { title: 'Компенсатор', take: 'компенсатор', options: ['compensator', 'choke'] },
  vertical: { title: 'Рукоять', take: 'вертикальную рукоять', options: ['vertical', 'bipod'] },
  angled: { title: 'Угловая рукоять', take: 'угловую рукоять', options: ['angled'] },
  pointer: { title: 'Лазер', take: 'лазер', options: ['pointer'] },
  standard: { title: 'Средний магазин', take: 'средний магазин', options: ['standard', 'carrier'] },
  long: { title: 'Большой магазин', take: 'большой магазин', options: ['long'] },
} satisfies Record<Module, FindKind>;

export type FindName = Module;

export type Stash = ReturnType<typeof createStash>;

const NAMES = Object.keys(FINDS) as FindName[];
const SALT = 102;

const findOf = (option: string) => NAMES.find((find) => (FINDS[find].options as string[]).includes(option));

const suits = (name: WeaponName, find: FindName) => Object.values(RACKS[name]).some(({ options: [, ...others] }) => others.some((option) => findOf(option.name) === find));

/** Что лежит в ящике этой клетки: из того, чего у нашедшего ещё нет. null: собрано всё. */
export const findIn = (cell: Cell, found: ReadonlySet<FindName>): FindName | null => {
  const first = Math.floor(chance(cell, SALT) * NAMES.length);
  return [...NAMES.slice(first), ...NAMES.slice(0, first)].find((find) => !found.has(find)) ?? null;
};

/**
 * Найденные модули. Находка остаётся до конца боя и годится на любое оружие, даже если его пока нет.
 * all: искать ничего не надо, доступно всё.
 */
export const createStash = ({ all = false } = {}) => {
  const found = new Set<FindName>();
  const fresh = new Set<FindName>();

  const inside = (cell: Cell) => findIn(cell, found);

  const add = (find: FindName) => [found, fresh].forEach((finds) => finds.add(find));

  const has = (name: WeaponName, slot: string, option: string) => {
    if (all || RACKS[name][slot].options[0].name === option) return true;
    const find = findOf(option);
    return find !== undefined && found.has(find);
  };

  return {
    inside,
    has,
    add,
    /** Всё найденное. */
    found: () => [...found],
    take(cell: Cell) {
      const find = inside(cell);
      if (find) add(find);
      return find;
    },
    /** Есть ли для оружия находка, которую игрок ещё не видел в крестовине. */
    hasNews: (name: WeaponName) => [...fresh].some((find) => suits(name, find)),
    look(name: WeaponName) {
      for (const find of fresh) if (suits(name, find)) fresh.delete(find);
    },
    /** Чем занять пустые места оружия: место и модуль. Большой магазин встаёт и вместо среднего. */
    spare: (name: WeaponName, fitted: Record<string, string>) =>
      Object.entries(RACKS[name]).flatMap(([slot, { options: [standard, ...others] }]) => {
        const owned = others.filter((other) => has(name, slot, other.name));
        const option = owned.find((other) => other.name === 'long') ?? (fitted[slot] === standard.name ? owned[0] : null);
        return option ? [[slot, option.name]] : [];
      }),
    reset() {
      found.clear();
      fresh.clear();
    },
  };
};
