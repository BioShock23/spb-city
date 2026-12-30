import assert from 'node:assert/strict';
import { test } from 'node:test';

import { startKillMark } from '../../src/kill/index.ts';
import { isHead, rewardOf } from '../../src/kill/reward.ts';
import { createDesktop } from '../support/life-page.ts';
import type { Hit } from '../../src/world/ballistics.ts';

const createStand = async () => {
  const { wait } = await createDesktop();
  const played: string[] = [];
  const mark = startKillMark((step) => played.push(step));
  const root = document.getElementById('slain')!;
  return { mark, played, wait, root, skulls: () => root.querySelectorAll('svg').length, points: () => root.querySelector('b')!.textContent };
};

test('RewardOf_HeadFromAfar_PaysMoreThanPlainKill', () => {
  // Act
  const [plain, best, officer] = [rewardOf({ name: 'Аня' }), rewardOf({ name: 'Аня', head: true, distance: 120.4 }), rewardOf({ name: '', officer: true })];

  // Assert
  assert.deepEqual([plain.points, best.points, officer.points], [100, 150, 50]);
  assert.deepEqual([plain.details, best.details], ['', 'В голову · 120 м']);
});

test('IsHead_PointAtTopOfBody_OnlyThenTrue', () => {
  // Arrange
  const at = (height: number) => ({ target: { bottom: 5, height: 1.8 }, point: [0, height, 0] }) as unknown as Hit;

  // Assert
  assert.deepEqual([isHead(at(6.7)), isHead(at(6.2))], [true, false]);
});

test('Show_TwoKillsInRow_PutsSkullsTogetherAndSumsPoints', async () => {
  // Arrange
  const { mark, played, root, skulls, points } = await createStand();

  // Act
  mark.show({ name: 'Аня' });
  mark.show({ name: 'Боря', head: true });

  // Assert
  assert.deepEqual([skulls(), points(), root.querySelector('p')!.textContent], [2, '+225', 'Боря']);
  assert.deepEqual(played, ['kill', 'killHead']);
});

test('Show_AfterPause_StartsCountingAnew', async () => {
  // Arrange
  const { mark, root, wait, skulls, points } = await createStand();
  mark.show({ name: 'Аня' });

  // Act
  wait(5000);
  const hidden = !root.classList.contains('on');
  mark.show({ name: 'Боря' });

  // Assert
  assert.ok(hidden);
  assert.deepEqual([skulls(), points()], [1, '+100']);
});
