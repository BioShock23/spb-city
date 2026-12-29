import assert from 'node:assert/strict';
import { test } from 'node:test';

import { road } from '../../support/police-roads-map.js';
import { loadPoliceRoads } from '../../support/subjects/police-roads.js';
import { createWorld } from '../../support/world.js';

test('Lead_GoalTwoCellsAwayFromRoad_LeadsToNearestPlaceOnRoad', async () => {
  // Arrange
  createWorld({ seed: 1 });
  const { createRoads } = await loadPoliceRoads();
  const roads = createRoads([road([[0, 0], [0, 100]])]);

  // Act
  const route = roads.lead(50, 50);

  // Assert
  assert.deepEqual(route.goal.place, [0, 50]);
});
