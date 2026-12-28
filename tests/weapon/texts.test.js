import { beforeEach, test } from 'node:test';

import { matchesGolden } from '../support/golden.js';
import { loadAim } from '../support/subjects/aim.js';
import { loadHipfire } from '../support/subjects/hipfire.js';
import { loadSmoke } from '../support/subjects/smoke.js';
import { createWorld } from '../support/world.js';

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
