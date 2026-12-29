import assert from 'node:assert/strict';
import { test } from 'node:test';

import { closenessOf } from '../../src/weapon/whizz.ts';

const EAR = [0, 1.7, 0];

for (const [name, from, to, expected] of [
  ['RightByTheEar', [0, 1.7, -30], [0, 1.7, 30], 1],
  ['OneMeterAside', [1, 1.7, -30], [1, 1.7, 30], 0.6],
  ['FarAside', [9, 1.7, -30], [9, 1.7, 30], 0],
  ['StoppedBeforeThePlayer', [0, 1.7, -30], [0, 1.7, -5], 0],
])
  test(`Whizz_Bullet${name}_IsHeardAsMuchAsItIsClose`, () => {
    // Act
    const closeness = closenessOf(from, to, EAR);

    // Assert
    assert.equal(Number(closeness.toFixed(3)), expected);
  });
