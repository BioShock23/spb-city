import assert from 'node:assert/strict';
import { before, test } from 'node:test';

import { createArena } from '../support/battle-arena.ts';
import { openTown } from '../support/real-town.ts';
import type { ArenaOptions } from '../support/battle-arena.ts';

const MINUTE = 60_000;
const SENNAYA = { x: 151, y: -1287 };
let town: Awaited<ReturnType<typeof openTown>>;

before(async () => {
  town = await openTown();
});

const play = (options: ArenaOptions) => {
  const arena = createArena(town as unknown as Parameters<typeof createArena>[0], { middle: SENNAYA, ...options });
  arena.prepare(900);
  arena.share();
  const begun = arena.now;
  while (arena.alive().length > 1 && arena.now - begun < 9 * MINUTE) arena.step();
  return { arena, lasted: arena.now - begun, deaths: arena.log.deaths.map(({ at }) => at - begun) };
};

test('Arena_TwentyBotsInRealCity_FightLastsAndThinsOutGradually', () => {
  // Act
  const { arena, lasted, deaths } = play({ seed: 2 });

  // Assert
  assert.equal(arena.alive().length, 1);
  assert.ok(lasted > 4 * MINUTE && lasted < 8 * MINUTE, `${lasted}`);
  assert.ok(deaths[0] > MINUTE && deaths[9] > 2 * MINUTE, `${deaths}`);
  assert.equal(arena.log.refused, 0);
  assert.equal(arena.log.water, 0);
  assert.ok(arena.log.deaths.filter(({ by }) => by).length > 12);
});

test('Arena_NineteenBotsInOneBrowser_CostLittleTimePerFrame', () => {
  // Act
  const { arena } = play({ seed: 3, count: 19 });

  // Assert
  const { times } = arena.stats;
  assert.ok(times.reduce((sum, time) => sum + time, 0) / times.length < 1.5);
});

test('Arena_BotsSplitBetweenTwoBrowsers_StillFightToTheEnd', () => {
  // Act
  const { arena } = play({ seed: 4, browsers: 2 });

  // Assert
  assert.equal(arena.alive().length, 1);
  assert.equal(arena.log.refused, 0);
});
