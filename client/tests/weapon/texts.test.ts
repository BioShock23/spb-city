import { beforeEach, test } from 'node:test';

import { matchesGolden } from '../support/golden.ts';
import { loadHipfire } from '../support/subjects/hipfire.ts';
import { createWorld } from '../support/world.ts';

beforeEach(() => createWorld());

for (const [name, loadSubject, key] of [['hipfire-style', loadHipfire, 'STYLE'], ['hipfire-marks', loadHipfire, 'MARKS']] as const)
  test(`Load_${name}_TextAsBefore`, async () => {
    // Arrange
    const subject = await loadSubject();

    // Act
    const text = subject[key];

    // Assert
    matchesGolden(`weapon/${name}`, text);
  });
