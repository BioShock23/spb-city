import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';

import { matchesGolden } from '../support/golden.js';
import { loadRecoil } from '../support/subjects/recoil.js';
import { createWorld } from '../support/world.js';

let createRecoil;

beforeEach(async () => {
  createWorld();
  ({ createRecoil } = await loadRecoil());
});

const track = (recoil, steps) => Array.from({ length: steps }, () => {
  recoil.step(1 / 60);
  return [recoil.shift(), recoil.turn(), recoil.view()];
});

for (const name of ['pistol', 'rifle', 'shotgun'])
  test(`Shot_${name}_MovesGunAsBefore`, () => {
    // Arrange
    const recoil = createRecoil(name);

    // Act
    recoil.shot();
    const path = track(recoil, 60);

    // Assert
    matchesGolden(`weapon/recoil-${name}`, path);
  });

test('Step_AfterShot_ReturnsToRest', () => {
  // Arrange
  const recoil = createRecoil('rifle');
  recoil.shot();

  // Act
  track(recoil, 300);

  // Assert
  assert.ok(Math.hypot(...recoil.shift(), ...recoil.turn()) < 1e-4);
});
