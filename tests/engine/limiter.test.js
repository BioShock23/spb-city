import assert from 'node:assert/strict';
import { test } from 'node:test';

import { limit } from '../../src/engine/page/audio/limiter.js';

test('Limit_QuietAndLoud_KeepsQuietAndNeverReachesOne', () => {
  // Act
  const [quiet, edge, volley, below] = [0.3, 0.7, 2, -2].map(limit);

  // Assert
  assert.deepEqual([quiet, edge], [0.3, 0.7]);
  assert.ok(volley > 0.95 && volley < 1 && below === -volley);
});
