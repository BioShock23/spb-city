import assert from 'node:assert/strict';
import { test } from 'node:test';

import { fallShape } from '../../src/shared/fall-shape.js';
import { headingOf } from '../../src/shared/heading.js';

test('FallShape_FlyingEastLookingEast_ReachesAhead', () => {
  // Act
  const { reach, aside, dive } = fallShape({ vx: 40, vy: 0, yaw: Math.PI / 2, sink: 34 });

  // Assert
  assert.deepEqual([reach, Math.abs(aside) < 1e-9, dive], [1, true, 0]);
});

test('FallShape_FlyingEastLookingNorth_LeansRight', () => {
  // Act
  const { reach, aside } = fallShape({ vx: 40, vy: 0, yaw: 0, sink: 46 });

  // Assert
  assert.deepEqual([reach, aside], [0, 1]);
});

test('HeadingOf_FallingAside_KeepsLook', () => {
  // Act
  const [falling, gliding] = ['fall', 'glide'].map((mode) => headingOf({ mode, vx: 20, vy: 0, yaw: 0 }));

  // Assert
  assert.deepEqual([falling, gliding], [0, Math.PI / 2]);
});
