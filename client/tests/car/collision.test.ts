// @ts-nocheck
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { rock, sway } from '../../src/car/body-motion.ts';
import { collide, WALL } from '../../src/car/collision.ts';

for (const [name, across] of [['Right', 20], ['Left', -20]])
  test(`Collide_GlancingWallTo${name}_LosesOnlyShareOfSidewaysSpeed`, () => {
    // Arrange
    const body = { x: 0, y: 0, vx: across, vy: -2, w: 0, mass: 1 };

    // Act
    const closing = collide(body, WALL, 0, 1, 0, 0);

    // Assert
    const impulse = 2 * 1.3;
    assert.equal(closing, 2);
    assert.ok(Math.abs(Math.abs(across) - Math.abs(body.vx) - impulse * 0.35) < 1e-9);
  });

test('Sway_HugeHits_KeepsBodyWithinLimits', () => {
  // Arrange
  const body = { yaw: 0, bodySway: [0, 0, 0, 0, 0, 0] };
  const seen = [];

  // Act
  for (let i = 0; i < 30; i++) {
    rock(body, 100, 100);
    sway(body, 0.02);
    seen.push(body.bodySway[0], body.bodySway[2], body.bodySway[4]);
  }

  // Assert
  assert.equal(Math.max(...seen.map(Math.abs)), 0.11);
});
