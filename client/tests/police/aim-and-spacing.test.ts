import assert from 'node:assert/strict';
import { test } from 'node:test';

import { createPoliceStand } from '../support/police-stand.ts';
import type { TracerDouble } from '../support/police-town.ts';

const STREET = [{ left: -200, right: -3, low: -200, high: 200 }, { left: 3, right: 200, low: -200, high: 200 }];

/** Насколько прямая выстрела проходит в стороне от груди игрока. */
const passesBy = ({ from, to }: TracerDouble, chest: number[]) => {
  const shot = to.map((value: number, i: number) => value - from[i]);
  const way = chest.map((value: number, i: number) => value - from[i]);
  const along = way.reduce((sum: number, value: number, i: number) => sum + value * shot[i], 0) / Math.hypot(...shot);
  return Math.sqrt(Math.max(0, Math.hypot(...way) ** 2 - along ** 2));
};

test('Shots_StandingPlayer_HitChestOrPassClearlyBy', async () => {
  // Arrange
  const stand = await createPoliceStand();
  stand.wantedLevel(1);
  stand.runUntil(() => stand.alive().length > 0);
  stand.standOff(stand.alive()[0], 10);
  const { x, y, eyeHeight: y3 } = stand.player;

  // Act
  stand.run(30);

  // Assert
  const gaps = stand.town.weapon.state.tracers.map((tracer) => passesBy(tracer, [x, y3 - 0.35, -y]));
  const [hits, misses] = [gaps.filter((gap: number) => gap < 1e-6), gaps.filter((gap: number) => gap >= 1e-6)];
  assert.equal(hits.length, stand.town.wounds.length);
  assert.ok(misses.length > 5 && hits.length > 5);
  assert.ok(Math.min(...misses) > 0.35 && Math.max(...misses) < 1.7, `${Math.min(...misses)}..${Math.max(...misses)}`);
});

for (const seed of [1, 2, 3, 4])
  test(`Reinforcement_Street${seed}_AppearsAwayFromOtherCops`, async () => {
    // Arrange
    const stand = await createPoliceStand({ seed, walls: STREET });
    const known = new Set();
    const gaps: number[] = [];
    stand.wantedLevel(5);

    // Act
    stand.run(20, () => {
      for (const cop of stand.alive()) {
        if (known.has(cop)) continue;
        for (const other of stand.alive()) if (other !== cop) gaps.push(Math.hypot(other.x - cop.x, other.y - cop.y));
        known.add(cop);
      }
    });

    // Assert
    assert.ok(gaps.length > 5);
    assert.ok(Math.min(...gaps) > 4.8, `${Math.min(...gaps)}`);
  });
