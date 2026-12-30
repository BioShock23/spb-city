import assert from 'node:assert/strict';
import { test } from 'node:test';

import { collect, isUseful, packOf, wantedFrom } from '../../src/battle/bots/belongings.ts';
import { FINDS } from '../../src/weapon/modules/stash.ts';
import { NOTHING } from '../../src/weapon/pack.ts';
import type { Bot } from '../../src/battle/bots/bot.ts';
import type { FindName } from '../../src/weapon/modules/stash.ts';
import type { Pack } from '../../src/net/protocol.ts';

const ALL = Object.keys(FINDS) as FindName[];
const MODULE: Pack = { ...NOTHING, modules: ['dot'] };
const PISTOL: Pack = { ...NOTHING, weapons: ['pistol'] };
const MEDKIT: Pack = { ...NOTHING, kits: 1 };

const botWith = (fields: object = {}) => ({ weapon: 'rifle', gun: {}, kits: 0, modules: new Set<FindName>(), ...fields }) as unknown as Bot;

for (const [name, bot, pack, useful] of [
  ['BareHandsAndModule', { gun: null, weapon: 'empty' }, MODULE, false],
  ['BareHandsAndPistol', { gun: null, weapon: 'empty' }, PISTOL, true],
  ['RifleAndPistol', {}, PISTOL, false],
  ['NewModule', {}, MODULE, true],
  ['AllModulesFound', { modules: new Set(ALL) }, MODULE, false],
  ['RoomForMedkit', { kits: 2 }, MEDKIT, true],
  ['NoRoomForMedkit', { kits: 3 }, MEDKIT, false],
] as const)
  test(`IsUseful_${name}_Is${useful}`, () => {
    // Arrange
    const owner = botWith(bot);

    // Act
    const answer = isUseful(owner, pack);

    // Assert
    assert.equal(answer, useful);
  });

test('WantedFrom_RichCrate_LeavesWorseGunExtraKitsAndKnownModules', () => {
  // Arrange
  const bot = botWith({ weapon: 'pistol', kits: 2, modules: new Set(['dot']) });

  // Act
  const wanted = wantedFrom(bot, { weapons: ['beretta', 'scar'], kits: 2, modules: ['dot', 'long'] });

  // Assert
  assert.deepEqual(wanted, { weapons: ['scar'], kits: 1, modules: ['long'] });
});

test('Collect_ModulesAndMedkits_AllGoIntoThePack', () => {
  // Arrange
  const bot = botWith();

  // Act
  for (const find of ALL.slice(0, 5)) collect(bot, { weapons: [], kits: 1, modules: [find] }, 0);

  // Assert
  const { weapons, kits, modules } = packOf(bot);
  assert.deepEqual([weapons, kits, new Set(modules).size], [['rifle'], 3, 5]);
});
