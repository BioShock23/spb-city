import { WEAPONS } from './catalog.ts';
import { MEDKIT, MODULE } from './crates/grid.ts';
import { FINDS } from './modules/stash.ts';
import { NOTHING, together } from './pack.ts';
import type { Pack } from '../net/protocol.ts';
import type { Arsenal, Deal } from './arsenal.ts';
import type { WeaponName } from './catalog.ts';
import type { Crate } from './crates/grid.ts';
import type { Kits } from './crates/kits.ts';
import type { FindName, Stash } from './modules/stash.ts';

export interface Offer extends Partial<Omit<Deal, 'kind'>> {
  kind: Deal['kind'] | 'kit' | 'module';
  find?: FindName;
  /** сколько аптечек */
  count?: number;
}

/** вещь в рюкзаке, которая игроку пригодится. pack: что попросить у сервера, чтобы её взять */
export interface Thing {
  id: string;
  offer: Offer;
  pack: Pack;
}

interface Belongings {
  arsenal: Arsenal;
  kits: Kits;
  stash: Stash;
  held: () => WeaponName | null;
}

const titleOf = (name: WeaponName) => WEAPONS[name].title.replace(/^[А-Я](?=[а-я])/, (letter: string) => letter.toLowerCase());

const TEXTS: Record<Offer['kind'], (offer: Offer) => string> = {
  ammo: () => 'Взять патроны',
  new: ({ name }) => `Взять ${titleOf(name!)}`,
  swap: ({ name, drop }) => `Сменить ${titleOf(drop!)} на ${titleOf(name!)}`,
  kit: ({ count = 1 }) => (count > 1 ? `Взять ${count} аптечки` : 'Взять аптечку'),
  module: ({ find }) => `Взять ${FINDS[find!].take}`,
};

export const describe = (offer: Offer) => TEXTS[offer.kind](offer);

/** Подпись плитки в рюкзаке. */
export const face = ({ kind, name, drop, find, count = 1 }: Offer) => {
  if (kind === 'kit') return { title: 'Аптечка', note: count > 1 ? `×${count}` : '' };
  if (kind === 'module') return { title: FINDS[find!].title, note: '' };
  return { title: WEAPONS[name!].title, note: { ammo: 'патроны', swap: `⇄ ${drop && WEAPONS[drop].title}`, new: '' }[kind] };
};

export type Offers = ReturnType<typeof createOffers>;

/** Что из находок игроку пригодится. Лишнее не предлагается вовсе. */
export const createOffers = ({ arsenal, kits, stash, held }: Belongings) => ({
  ofCrate(crate: Crate): Offer | null {
    if (crate.weapon === MEDKIT) return kits.room ? { kind: 'kit' } : null;
    if (crate.weapon !== MODULE) return arsenal.offer(crate.weapon, held());
    const find = stash.inside(crate);
    return find && { kind: 'module', find };
  },

  /** Сначала оружие, потом аптечки, потом модули. */
  ofPack({ weapons, kits: count, modules }: Pack): Thing[] {
    const guns = (weapons as WeaponName[]).flatMap((name) => {
      const offer = arsenal.offer(name, held(), { bag: true });
      return offer ? [{ id: name, offer, pack: { ...NOTHING, weapons: [name] } }] : [];
    });
    const wanted = Math.min(count, kits.room);
    const cure: Thing[] = wanted ? [{ id: MEDKIT, offer: { kind: 'kit', count: wanted }, pack: { ...NOTHING, kits: wanted } }] : [];
    const finds = modules.filter((find) => !stash.found().includes(find)).map((find): Thing => ({ id: find, offer: { kind: 'module', find }, pack: { ...NOTHING, modules: [find] } }));
    return [...guns, ...cure, ...finds];
  },

  /** Всё, что можно забрать разом: оружие из рук ради чужого так не отдают. */
  allOf(things: Thing[]): Pack {
    let free = arsenal.slots.filter((slot) => !slot).length;
    return together(things.filter(({ offer: { kind } }) => (kind === 'new' ? free-- > 0 : kind !== 'swap')).map(({ pack }) => pack));
  },
});
