import assert from 'node:assert/strict';
import { before, test } from 'node:test';

import { createArena, readArenaCars } from '../support/battle-arena.ts';
import { openTown } from '../support/real-town.ts';
import type { ArenaOptions } from '../support/battle-arena.ts';

const MINUTE = 60_000;
const SENNAYA = { x: 151, y: -1287 };
const CARS = readArenaCars('Сенная площадь');
let town: Awaited<ReturnType<typeof openTown>>;

before(async () => {
  town = await openTown();
});

const play = (options: ArenaOptions) => {
  const arena = createArena(town as unknown as Parameters<typeof createArena>[0], { middle: SENNAYA, cars: CARS, ...options });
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
  assert.ok(deaths[0] > 0.7 * MINUTE && deaths[9] > 1.7 * MINUTE, `${deaths}`);
  assert.equal(arena.log.refused, 0);
  assert.equal(arena.log.water, 0);
  assert.ok(arena.log.deaths.filter(({ by }) => by).length > 12);
  assert.ok(arena.log.rides.length > 6 && arena.log.rides.some(({ metres }) => metres > 150), `${arena.log.rides.length}`);
  const landed = arena.log.landings.map((at, i) => at - arena.log.jumps[i]);
  assert.ok(landed.reduce((sum, time) => sum + time, 0) / landed.length < 22_000);
});

test('Arena_FirstMinuteAfterFlight_AlmostEveryoneHasGun', () => {
  // Arrange
  const arena = createArena(town as unknown as Parameters<typeof createArena>[0], { middle: SENNAYA, cars: CARS, seed: 6 });
  arena.prepare(900);
  arena.share();
  const begun = arena.now;

  // Act
  while (arena.now - begun < MINUTE) arena.step();

  // Assert
  const unarmed = [...arena.clients[0].bots.bots.values()].filter(({ gun }) => !gun);
  assert.ok(unarmed.length <= 1, `${unarmed.length}`);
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
