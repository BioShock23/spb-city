import assert from 'node:assert/strict';
import { test } from 'node:test';

import { parseHint } from '../../src/ui/menu/hints.ts';

test('ParseHint_SentenceAfterLabel_IsDropped', () => {
  // Act
  const keys = parseHint('Space — прыжок. Держитесь подальше от воды');

  // Assert
  assert.deepEqual(keys, [{ names: ['Пробел'], label: 'прыжок' }]);
});
