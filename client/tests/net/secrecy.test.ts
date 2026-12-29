// @ts-nocheck
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { createSecrecy } from '../../src/net/secrecy.ts';

const PLACES = { 2: { x: 40, y: 0 }, 3: { x: 400, y: 0 }, 4: { x: 10, y: 0 } };
const DOTS = Object.entries(PLACES).map(([id, place]) => ({ id: Number(id), mode: 'walk', ...place }));
const PLAYER = { x: 0, y: 0 };

const createStand = ({ battle = true, phase = 'fight', dots = DOTS } = {}) => {
  const secrecy = createSecrecy({ battle, peers: { own: 1, marks: () => dots, place: (id: number) => PLACES[id] } });
  secrecy.receive({ type: 'welcome', id: 1 });
  if (battle) secrecy.receive({ type: 'round', phase });
  return secrecy;
};
const idsOf = (secrecy, now = 0) => secrecy.marks(PLAYER, now).map(({ id }) => id);

test('Marks_InCity_ShowsEveryone', () => {
  // Arrange
  const secrecy = createStand({ battle: false });

  // Act
  const ids = idsOf(secrecy);

  // Assert
  assert.deepEqual([ids, secrecy.open], [[2, 3, 4], true]);
});

test('Marks_InFight_ShowsOnlyRecentShootersNearby', () => {
  // Arrange
  const secrecy = createStand();
  secrecy.heard(2, 1000);
  secrecy.heard(3, 1000);

  // Act
  const seen = [idsOf(secrecy, 2500), idsOf(secrecy, 3500)];

  // Assert
  assert.deepEqual([seen, secrecy.open], [[[2], []], false]);
});

test('Marks_OwnPlayerIsOut_ShowsEveryoneUntilNextRound', () => {
  // Arrange
  const secrecy = createStand();
  secrecy.receive({ type: 'placed', id: 2, place: 9 });
  const before = secrecy.open;

  // Act
  secrecy.receive({ type: 'placed', id: 1, place: 8 });
  const watching = idsOf(secrecy);
  secrecy.receive({ type: 'welcome', id: 1 });
  secrecy.receive({ type: 'round', phase: 'fight' });

  // Assert
  assert.deepEqual([before, watching, secrecy.open], [false, [2, 3, 4], false]);
});

test('Marks_WhileGathering_SkipsThoseWhoOnlyWatch', () => {
  // Arrange
  const secrecy = createStand({ phase: 'gathering', dots: [...DOTS, { id: 9, mode: 'plane', x: 0, y: 0 }] });

  // Act
  const ids = idsOf(secrecy);

  // Assert
  assert.deepEqual(ids, [2, 3, 4]);
});
