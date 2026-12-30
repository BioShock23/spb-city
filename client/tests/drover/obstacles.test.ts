import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

import { bakeTiles, battleTiles } from '../../scripts/obstacles.ts';
import type { Obstacles } from '../../src/drover/obstacles.ts';

const baked: Obstacles = JSON.parse(readFileSync(new URL('../../data/obstacles.json', import.meta.url), 'utf8'));

test('BakedObstacles_EveryArena_HasItsTiles', () => {
  assert.deepEqual(baked.tiles.map(({ tile }) => tile), battleTiles());
});

test('BakedObstacles_TileBuiltAgain_IsTheSame', { timeout: 60_000 }, async () => {
  // Arrange
  const known = baked.tiles.find(({ fences, cars }) => fences.length && cars.length)!;

  // Act
  const [fresh] = await bakeTiles([known.tile]);

  // Assert
  assert.deepEqual(fresh, known);
});
