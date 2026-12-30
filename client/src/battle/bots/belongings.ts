import { WEAPONS } from '../../weapon/catalog.ts';
import { MEDKIT, MODULE } from '../../weapon/crates/grid.ts';
import { findIn } from '../../weapon/modules/stash.ts';
import { equip } from './bot.ts';
import { handlingOf, isGun } from './gun.ts';
import type { Pack } from '../../net/protocol.ts';
import type { Crate } from '../../weapon/crates/grid.ts';
import type { Bot } from './bot.ts';

const MOST_KITS = 3;

/** Пригодится ли боту то, что в ящике. С голыми руками ему нужно только оружие. */
export const isUseful = (bot: Pick<Bot, 'gun' | 'weapon' | 'kits' | 'modules'>, crate: Crate) => {
  if (!bot.gun) return isGun(crate.weapon);
  if (crate.weapon === MEDKIT) return bot.kits < MOST_KITS;
  if (crate.weapon === MODULE) return findIn(crate, bot.modules) !== null;
  return handlingOf(crate.weapon)!.rank > handlingOf(bot.weapon)!.rank;
};

/** Бот открыл ящик и забрал, что в нём было. */
export const collect = (bot: Bot, crate: Crate, now: number) => {
  if (crate.weapon === MEDKIT) bot.kits = Math.min(MOST_KITS, bot.kits + 1);
  else if (crate.weapon === MODULE) {
    const find = findIn(crate, bot.modules);
    if (find) bot.modules.add(find);
  } else equip(bot, crate.weapon, now);
};

/** Что выпадет, если бот погибнет. */
export const packOf = ({ weapon, kits, modules }: Pick<Bot, 'weapon' | 'kits' | 'modules'>): Pack => ({ weapons: weapon in WEAPONS ? [weapon] : [], kits, modules: [...modules] });
