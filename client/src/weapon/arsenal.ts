import { WEAPONS } from './catalog.ts';
import { restock } from './magazine.ts';
import type { WeaponName } from './catalog.ts';
import type { Rounds } from './magazine.ts';

/** с чем начинают: места под оружие и патроны */
export interface Outfit {
  slots: (WeaponName | null)[];
  ammo: Partial<Record<WeaponName, Rounds>>;
}

/** что даст находка: патроны, новое оружие или обмен на drop */
export interface Deal {
  kind: 'ammo' | 'new' | 'swap';
  name: WeaponName;
  drop?: WeaponName;
}

/** bag: оружие лежит в сумке, а не в ящике, drop: что отдать взамен, rounds: сколько в нём патронов, если игрок сам его здесь оставил */
export interface Source {
  bag?: boolean;
  drop?: WeaponName;
  rounds?: Rounds;
}

export type Arsenal = ReturnType<typeof createArsenal>;

const EMPTY = { loaded: 0, reserve: 0 };

/** С чем игрок начинает: пистолет с двумя магазинами и свободное место под второе оружие. */
export const START: Outfit = { slots: ['pistol', null], ammo: { pistol: { loaded: 15, reserve: 15 } } };

/** Начало боя: руки пустые. */
export const BARE: Outfit = { slots: [null, null], ammo: {} };

/** Патроны к нему есть в любом ящике. */
const SIDEARM = 'pistol';

/** Что игрок несёт и сколько у него патронов. */
export const createArsenal = (outfit = START) => {
  const carried = [...outfit.slots];
  const stores = Object.fromEntries(Object.keys(WEAPONS).map((name) => [name, { ...EMPTY, ...outfit.ammo[name as WeaponName] }])) as Record<WeaponName, Rounds>;
  const has = (name: WeaponName | null) => Boolean(name) && carried.includes(name);

  const wants = (name: WeaponName) => has(name) && stores[name].reserve < WEAPONS[name].reserve;

  /** Что даст оружие name тому, кто держит held: патроны, новое оружие, обмен на drop или ничего. bag: оно лежит в сумке, а не в ящике. */
  const offer = (name: WeaponName, held: WeaponName | null, { bag = false } = {}): Deal | null => {
    if (has(name)) return wants(name) || (!bag && wants(SIDEARM)) ? { kind: 'ammo', name } : null;
    if (carried.includes(null)) return { kind: 'new', name };
    return { kind: 'swap', name, drop: has(held) ? held! : carried.at(-1)! };
  };

  const refill = (name: WeaponName, magazines?: number) => {
    if (has(name)) stores[name].reserve = restock(stores[name].reserve, WEAPONS[name], magazines);
  };

  return {
    ammo: stores,
    slots: carried,
    has,
    owned: () => carried.filter(Boolean) as WeaponName[],
    offer,
    /** В сумке полный магазин и один запасной, в ящике на магазин больше и патроны к пистолету. */
    take(name: WeaponName, held: WeaponName | null, { bag = false, drop, rounds }: Source = {}) {
      const deal = offer(name, held, { bag });
      if (!deal) return null;
      if (deal.kind === 'swap' && drop && has(drop)) deal.drop = drop;
      const fresh = deal.kind !== 'ammo';
      if (fresh) {
        carried[carried.indexOf(deal.drop ?? null)] = name;
        if (deal.drop) Object.assign(stores[deal.drop], EMPTY);
        Object.assign(stores[name], rounds ?? { loaded: WEAPONS[name].capacity, reserve: 0 });
      }
      if (fresh && rounds) return deal;
      if (bag) refill(name, fresh ? 1 : 2);
      else for (const refilled of new Set<WeaponName>([name, SIDEARM])) refill(refilled);
      return deal;
    },
    /** Снова то, с чем начинали. */
    reset() {
      carried.splice(0, carried.length, ...outfit.slots);
      for (const [name, store] of Object.entries(stores)) Object.assign(store, EMPTY, outfit.ammo[name as WeaponName]);
    },
  };
};
