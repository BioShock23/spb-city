import { WEAPONS } from './catalog.js';
import { restock } from './magazine.js';

const EMPTY = { loaded: 0, reserve: 0 };

/** С чем игрок начинает: пистолет с двумя магазинами и свободное место под второе оружие. */
export const START = { slots: ['pistol', null], ammo: { pistol: { loaded: 15, reserve: 15 } } };

/** Патроны к нему есть в любом ящике: самих пистолетов на улице нет. */
const SIDEARM = 'pistol';

/** Что игрок несёт и сколько у него патронов. */
export const createArsenal = ({ slots, ammo } = START) => {
  const carried = [...slots];
  const stores = Object.fromEntries(Object.keys(WEAPONS).map((name) => [name, { ...EMPTY, ...ammo[name] }]));
  const has = (name) => carried.includes(name);

  const wants = (name) => has(name) && stores[name].reserve < WEAPONS[name].reserve;

  /** Что даст ящик с оружием name тому, кто держит held: патроны, новое оружие, обмен на drop или ничего. */
  const offer = (name, held) => {
    if (has(name)) return wants(name) || wants(SIDEARM) ? { kind: 'ammo', name } : null;
    if (carried.includes(null)) return { kind: 'new', name };
    return { kind: 'swap', name, drop: has(held) ? held : carried.at(-1) };
  };

  return {
    ammo: stores,
    slots: carried,
    has,
    owned: () => carried.filter(Boolean),
    offer,
    take(name, held) {
      const deal = offer(name, held);
      if (!deal) return null;
      if (deal.kind !== 'ammo') {
        carried[carried.indexOf(deal.drop ?? null)] = name;
        if (deal.drop) Object.assign(stores[deal.drop], EMPTY);
        Object.assign(stores[name], { loaded: WEAPONS[name].capacity, reserve: 0 });
      }
      for (const refilled of new Set([name, SIDEARM])) if (has(refilled)) stores[refilled].reserve = restock(stores[refilled].reserve, WEAPONS[refilled]);
      return deal;
    },
  };
};
