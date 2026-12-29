// @ts-nocheck
import { beforeEach, test } from 'node:test';

import { matchesGolden } from '../support/golden.ts';
import { loadAim } from '../support/subjects/aim.ts';
import { loadHipfire } from '../support/subjects/hipfire.ts';
import { loadSmoke } from '../support/subjects/smoke.ts';
import { createWorld } from '../support/world.ts';

beforeEach(() => createWorld());

for (const [name, loadSubject, key] of [['aim-shader', loadAim, 'SHADER'], ['smoke-shader', loadSmoke, 'SHADER'], ['hipfire-style', loadHipfire, 'STYLE'], ['hipfire-marks', loadHipfire, 'MARKS']])
  test(`Load_${name}_TextAsBefore`, async () => {
    // Arrange
    const subject = await loadSubject();

    // Act
    const text = subject[key];

    // Assert
    matchesGolden(`weapon/${name}`, text);
  });
