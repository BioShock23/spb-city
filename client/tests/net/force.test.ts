import assert from 'node:assert/strict';
import { test } from 'node:test';

import { createForce } from '../../src/net/force.ts';
import type { Force } from '../../src/net/force.ts';
import type { Officer } from '../../src/net/protocol.ts';
import type { PoliceReport } from '../../src/police/report.ts';

interface Stand {
  officers: PoliceReport[];
  sent: Officer[][];
  force: Force;
}

const cop = (x: number) => ({ number: 1, health: 100, mode: 'walk', weapon: 'pistol', x, y: 0, height: 0, yaw: 0, pitch: 0 }) as PoliceReport;

const createStand = () => {
  const stand = { officers: [], sent: [] } as unknown as Stand;
  stand.force = createForce({ police: () => ({ report: () => stand.officers }), send: (list) => stand.sent.push(list) });
  return stand;
};

test('Step_NoPolice_SendsNothing', () => {
  // Arrange
  const { force, sent } = createStand();

  // Act
  for (let now = 0; now < 1000; now += 50) force.step(now, now);

  // Assert
  assert.deepEqual(sent, []);
});

test('Step_PoliceComesAndLeaves_SendsTenTimesPerSecondAndOneEmptyList', () => {
  // Arrange
  const stand = createStand();

  // Act
  for (let now = 0; now < 500; now += 10) {
    stand.officers = now < 300 ? [cop(now / 100)] : [];
    stand.force.step(now, now + 7000);
  }

  // Assert
  assert.deepEqual(stand.sent.map((list) => list.length), [1, 1, 1, 0]);
  const [, [{ number, health, motion }]] = stand.sent;
  assert.deepEqual([number, health, motion.at, motion.x], [1, 100, 7100, 1]);
  assert.ok(Math.abs(motion.vx - 10) < 1e-6);
});
