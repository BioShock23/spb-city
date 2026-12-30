import assert from 'node:assert/strict';
import { test } from 'node:test';

import { collect, isUseful, packOf } from '../../src/battle/bots/belongings.ts';
import { MEDKIT, MODULE } from '../../src/weapon/crates/grid.ts';
import { FINDS } from '../../src/weapon/modules/stash.ts';
import type { Bot } from '../../src/battle/bots/bot.ts';
import type { FindName } from '../../src/weapon/modules/stash.ts';
import type { CrateKind } from '../../src/weapon/crates/grid.ts';

const ALL = Object.keys(FINDS) as FindName[];

const crateOf = (weapon: CrateKind) => ({ column: 2001, row: 1999, x: 0, y: 0, height: 0, yaw: 0, weapon });

const botWith = (fields: object = {}) => ({ weapon: 'rifle', gun: {}, kits: 0, modules: new Set<FindName>(), ...fields }) as unknown as Bot;

for (const [name, bot, kind, useful] of [
  ['BareHandsAndModule', { gun: null, weapon: 'empty' }, MODULE, false],
  ['BareHandsAndPistol', { gun: null, weapon: 'empty' }, 'pistol', true],
  ['RifleAndPistol', {}, 'pistol', false],
  ['NewModule', {}, MODULE, true],
  ['AllModulesFound', { modules: new Set(ALL) }, MODULE, false],
  ['RoomForMedkit', { kits: 2 }, MEDKIT, true],
  ['NoRoomForMedkit', { kits: 3 }, MEDKIT, false],
] as const)
  test(`IsUseful_${name}_Is${useful}`, () => {
    // Arrange
    const crate = crateOf(kind);

    // Act
    const answer = isUseful(botWith(bot), crate);

    // Assert
    assert.equal(answer, useful);
  });

test('Collect_ModulesAndMedkits_AllGoIntoThePack', () => {
  // Arrange
  const bot = botWith();

  // Act
  for (let i = 0; i < 5; i++) for (const kind of [MEDKIT, MODULE] as const) collect(bot, crateOf(kind), 0);

  // Assert
  const { weapons, kits, modules } = packOf(bot);
  assert.deepEqual([weapons, kits, new Set(modules).size], [['rifle'], 3, 5]);
});
