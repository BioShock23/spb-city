import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

import { readArenas } from '../../scripts/battlefields/arenas.ts';
import { openBakery } from '../../scripts/battlefields/bundle.ts';
import { createGround } from '../../scripts/battlefields/ground.ts';
import { bakeLandmarks, bakeTiles, tilesUnder } from '../../scripts/battlefields/obstacles.ts';
import { BATTLE } from '../../src/weapon/crates/grid.ts';
import { openTown } from '../support/real-town.ts';

const arenas = readArenas();

test('Bake_SmallestPlaceAgain_IsTheSameOnTheServer', { timeout: 240_000 }, async () => {
  // Arrange
  const place = arenas.reduce((small, arena) => (arena.radius < small.radius ? arena : small));
  const file = `../../../server/fields/${String(arenas.indexOf(place)).padStart(2, '0')}.bin`;

  // Act
  const [landmarks, tiles] = await Promise.all([bakeLandmarks(), bakeTiles(tilesUnder([place]))]);
  const bake = await openBakery({ ...landmarks, tiles });
  const field = Buffer.from(bake(place));

  // Assert
  assert.ok(field.equals(readFileSync(new URL(file, import.meta.url))), 'карта устарела, запустите npm run bake');
});

const town = await openTown();

for (const name of ['Сенная площадь', 'Невский и Казанский', 'Купчино'])
  test(`PlaceCrate_${name}_FillsYardsAndAllCratesAreReachable`, () => {
    // Arrange
    const arena = arenas.find((one) => one.name === name)!;
    const ground = createGround(town as unknown as Parameters<typeof createGround>[0], arena);
    const cells = BATTLE.cellsAround(arena.x, arena.y, 11).filter(({ column, row }) => Math.hypot((column - 1999.5) * 50 - arena.x, (row - 1999.5) * 50 - arena.y) < arena.radius - 50);

    // Act
    const crates = cells.map((cell) => BATTLE.placeCrate(town, cell)).filter((crate) => crate !== null);

    // Assert
    assert.ok(crates.length > cells.length * 0.85, `${crates.length} ${cells.length}`);
    assert.deepEqual(crates.filter(({ x, y }) => !ground.isReachable(x, y)), []);
    assert.ok(crates.filter(({ x, y }) => !town.streetAt(x, y, 10)).length > crates.length * 0.25);
  });
