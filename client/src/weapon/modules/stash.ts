import { chance } from '../crates/grid.ts';
import { RACKS } from './catalog.ts';
import type { WeaponName } from '../catalog.ts';
import type { Cell } from '../crates/grid.ts';

/** options: какие модули крестовины открывает находка, на разном оружии они называются по-разному. take: что написать у ящика */
interface FindKind {
  take: string;
  options: string[];
}

export const FINDS = {
  dot: { take: 'коллиматор', options: ['collimator', 'reflex'] },
  holographic: { take: 'голографический прицел', options: ['holographic'] },
  magnifier: { take: 'оптику ×3', options: ['magnifier'] },
  scope: { take: 'снайперский прицел', options: ['scope', 'heavyScope'] },
  suppressor: { take: 'глушитель', options: ['suppressor'] },
  compensator: { take: 'компенсатор', options: ['compensator', 'choke'] },
  vertical: { take: 'вертикальную рукоять', options: ['vertical', 'bipod'] },
  angled: { take: 'угловую рукоять', options: ['angled'] },
  pointer: { take: 'лазер', options: ['pointer'] },
  standard: { take: 'средний магазин', options: ['standard', 'carrier'] },
  long: { take: 'большой магазин', options: ['long'] },
} satisfies Record<string, FindKind>;

export type FindName = keyof typeof FINDS;

export type Stash = ReturnType<typeof createStash>;

const NAMES = Object.keys(FINDS) as FindName[];
const SALT = 102;

const findOf = (option: string) => NAMES.find((find) => (FINDS[find].options as string[]).includes(option));

const suits = (name: WeaponName, find: FindName) => Object.values(RACKS[name]).some(({ options: [, ...others] }) => others.some((option) => findOf(option.name) === find));

/**
 * Найденные модули. Находка остаётся до конца боя и годится на любое оружие, даже если его пока нет.
 * all: искать ничего не надо, доступно всё.
 */
export const createStash = ({ all = false } = {}) => {
  const found = new Set<FindName>();
  const fresh = new Set<FindName>();

  /** Что лежит в ящике этой клетки: из того, чего у игрока ещё нет. null: собрано всё. */
  const inside = (cell: Cell): FindName | null => {
    const first = Math.floor(chance(cell, SALT) * NAMES.length);
    return [...NAMES.slice(first), ...NAMES.slice(0, first)].find((find) => !found.has(find)) ?? null;
  };

  const has = (name: WeaponName, slot: string, option: string) => {
    if (all || RACKS[name][slot].options[0].name === option) return true;
    const find = findOf(option);
    return find !== undefined && found.has(find);
  };

  return {
    inside,
    has,
    take(cell: Cell) {
      const find = inside(cell);
      if (find) [found, fresh].forEach((finds) => finds.add(find));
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
