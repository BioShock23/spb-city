import { WEAPONS } from '../../weapon/catalog.ts';
import { isEmpty } from '../../weapon/pack.ts';
import { equip } from './bot.ts';
import { handlingOf, isGun } from './gun.ts';
import type { Pack, Weapon } from '../../net/protocol.ts';
import type { Bot } from './bot.ts';

const MOST_KITS = 3;

/** Что из этих вещей боту пригодится: оружие только лучше своего. */
export const wantedFrom = (bot: Pick<Bot, 'gun' | 'weapon' | 'kits' | 'modules'>, { weapons, kits, modules }: Pack): Pack => {
  const rankOf = (name: Weapon) => handlingOf(name)?.rank ?? -1;
  const best = weapons.filter(isGun).sort((a, b) => rankOf(b) - rankOf(a)).slice(0, 1);
  return {
    weapons: best.filter((name) => !bot.gun || rankOf(name) > rankOf(bot.weapon)),
    kits: Math.min(kits, MOST_KITS - bot.kits),
    modules: modules.filter((find) => !bot.modules.has(find)),
  };
};

/** Стоит ли идти к ящику. С голыми руками боту нужно только оружие. */
export const isUseful = (bot: Parameters<typeof wantedFrom>[0], pack: Pack) => {
  const wanted = wantedFrom(bot, pack);
  return bot.gun ? !isEmpty(wanted) : wanted.weapons.length > 0;
};

/** Бот забрал эти вещи. */
export const collect = (bot: Bot, { weapons, kits, modules }: Pack, now: number) => {
  bot.kits = Math.min(MOST_KITS, bot.kits + kits);
  for (const find of modules) bot.modules.add(find);
  for (const name of weapons) equip(bot, name, now);
};

/** Что выпадет, если бот погибнет. */
export const packOf = ({ weapon, kits, modules }: Pick<Bot, 'weapon' | 'kits' | 'modules'>): Pack => ({ weapons: weapon in WEAPONS ? [weapon] : [], kits, modules: [...modules] });
