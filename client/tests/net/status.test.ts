import assert from 'node:assert/strict';
import { test } from 'node:test';

import { createStatus } from '../../src/net/status.ts';
import { createWorld } from '../support/world.ts';

const createStand = (options?: { battle?: boolean }) => {
  const { document } = createWorld({ html: '<div id="pl"></div>' });
  return { status: createStatus(options), line: document.querySelector('#pl')!.firstElementChild as HTMLElement };
};
const CALM = { people: 3, ready: true, kills: 1 } as Parameters<ReturnType<typeof createStatus>['show']>[0];

test('Show_Calm_CountsPeopleInBattleAndCity', () => {
  // Arrange
  const [battle, city] = [createStand({ battle: true }), createStand()];

  // Act
  for (const { status } of [battle, city]) status.show(CALM);

  // Assert
  assert.deepEqual([battle, city].map(({ line }) => line.querySelector('span')!.textContent), ['Игроки: 3', 'В игре: 3 · убито: 1']);
});

test('Show_BattleNewsAndLostConnection_LineIsVisible', () => {
  // Arrange
  const { status, line } = createStand({ battle: true });

  // Act
  status.tell('Аня здесь');
  status.show(CALM);
  const news = line!.querySelector('span')!.textContent;
  status.show({ ...CALM, ready: false, once: true });

  // Assert
  assert.equal(news, 'Аня здесь');
  assert.equal(line!.hidden, false);
  assert.ok(line!.classList.contains('off'));
});
