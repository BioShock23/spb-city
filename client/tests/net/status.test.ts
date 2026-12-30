import assert from 'node:assert/strict';
import { test } from 'node:test';

import { createStatus } from '../../src/net/status.ts';
import { createWorld } from '../support/world.ts';

const createStand = (options?: { battle?: boolean }) => {
  const { document } = createWorld({ html: '<div id="pl"></div>' });
  return { status: createStatus(options), line: document.querySelector('#pl')!.firstChild as HTMLElement };
};
const CALM = { online: 3, ready: true, kills: 1 } as Parameters<ReturnType<typeof createStatus>['show']>[0];

test('Show_CalmBattle_LineIsHiddenButCityCounts', () => {
  // Arrange
  const [battle, city] = [createStand({ battle: true }), createStand()];

  // Act
  for (const { status } of [battle, city]) status.show(CALM);

  // Assert
  assert.deepEqual([battle.line!.hidden, city.line!.hidden], [true, false]);
});

test('Show_BattleNewsAndLostConnection_LineIsVisible', () => {
  // Arrange
  const { status, line } = createStand({ battle: true });

  // Act
  status.tell('Аня здесь');
  status.show(CALM);
  const news = line!.textContent;
  status.show({ ...CALM, ready: false, once: true });

  // Assert
  assert.equal(news, 'Аня здесь');
  assert.equal(line!.hidden, false);
  assert.ok(line!.classList.contains('off'));
});
