import assert from 'node:assert/strict';
import { test } from 'node:test';
import { isInGarlandZone } from '../../src/engine/page/render/new-year-lights/garland-zones.ts';

for (const [name, x, y, expected] of [
  ['OnNevskySidewalk', 1800, -700, true],
  ['BlockAwayFromNevsky', 1800, -640, false],
  ['InsideSquareCircle', 330, 60, true],
  ['OutsideSquareCircle', 330, 121, false],
] as [string, number, number, boolean][])
  test(`IsInGarlandZone_${name}_Returns${expected}`, () => {
    // Act
    const isLit = isInGarlandZone(x, y);

    // Assert
    assert.equal(isLit, expected);
  });
