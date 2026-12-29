// @ts-nocheck
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { createGuard } from '../../src/shared/guard.ts';

test('Guard_ActionFailsTwice_ComplainsOnceAndLetsOthersWork', () => {
  // Arrange
  const complaints = [];
  const guard = createGuard((title) => complaints.push(title));
  const fail = () => {
    throw new Error('сломалось');
  };

  // Act
  const answers = [guard('боты', fail), guard('боты', fail), guard('круг', () => 7)];

  // Assert
  assert.deepEqual(answers, [undefined, undefined, 7]);
  assert.deepEqual(complaints, ['боты']);
});
