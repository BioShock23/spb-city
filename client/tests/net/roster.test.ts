import assert from 'node:assert/strict';
import { test } from 'node:test';

import { createRosterPanel } from '../../src/net/roster-panel.ts';
import { createRoster } from '../../src/net/roster.ts';
import { createWorld } from '../support/world.ts';
import type { ServerMessage } from '../../src/net/protocol.ts';

const enter = ({ battle = true, name = 'Боря' } = {}) => {
  const roster = createRoster({ battle, nickname: () => name });
  const tell = (...messages: object[]) => messages.forEach((message) => roster.receive(message as ServerMessage));
  tell({ type: 'welcome', id: 1, people: [{ id: 2, name: 'Аня', bot: false }] });
  return { roster, tell };
};
const namesOf = ({ roster }: ReturnType<typeof enter>) => roster.table().groups.map(({ title, members }) => [title, ...members.map(({ name }) => name)]);

test('Table_BattleWithBots_PeopleAndBotsAreApartAndOnlyPeopleCount', () => {
  // Arrange
  const stand = enter();

  // Act
  stand.tell({ type: 'joined', id: 3, name: 'Витя', bot: true }, { type: 'joined', id: 4, name: 'Галя', bot: false }, { type: 'left', id: 2 });

  // Assert
  assert.deepEqual(namesOf(stand), [['Игроки', 'Боря', 'Галя'], ['Боты', 'Витя']]);
  assert.equal(stand.roster.people, 2);
});

test('Table_DeathsInBattle_CountsKillsAndPutsDefeatedLast', () => {
  // Arrange
  const stand = enter();
  stand.tell({ type: 'joined', id: 3, name: 'Витя', bot: false }, { type: 'round', phase: 'fight' });

  // Act
  stand.tell({ type: 'died', id: 1, by: 3 }, { type: 'placed', id: 1, place: 3, kills: 2 }, { type: 'died', id: 9, by: 9 });
  const { scored, groups } = stand.roster.table();

  // Assert
  assert.ok(scored);
  assert.deepEqual(groups[0]!.members.map(({ name, kills, out }) => [name, kills, out]), [['Витя', 1, false], ['Аня', 0, false], ['Боря', 2, true]]);
});

test('Table_NoNicknameAndGathering_OwnNameIsLikeOnServerAndKillsAreHidden', () => {
  // Arrange
  const stand = enter({ name: '' });

  // Act
  stand.tell({ type: 'round', phase: 'gathering' });

  // Assert
  assert.deepEqual(namesOf(stand), [['Игроки', 'Игрок 1', 'Аня']]);
  assert.equal(stand.roster.table().scored, false);
});

const createPanelStand = () => {
  const { document } = createWorld({ html: '<div id="top"></div><button id="opener"></button><input id="nick">' });
  document.body.className = 'play';
  const opener = document.querySelector('#opener') as unknown as HTMLElement;
  const [panel, { roster }] = [createRosterPanel(opener), enter()];
  const root = document.querySelector('#roster') as unknown as HTMLElement;
  const isShown = (ready = true) => {
    panel.show(roster.table, ready);
    return !root.hidden;
  };
  const press = (from: Pick<Element, 'dispatchEvent'> = document.body as unknown as Element) => from.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyP', bubbles: true }));
  return { document, opener, root, isShown, press };
};

test('Press_KeyAndButton_OpenAndCloseList', () => {
  // Arrange
  const { opener, root, isShown, press } = createPanelStand();

  // Act
  const before = isShown();
  press();
  const opened = isShown();
  opener.click();
  const closed = isShown();

  // Assert
  assert.deepEqual([before, opened, closed], [false, true, false]);
  assert.deepEqual([...root.querySelectorAll('li span')].map(({ textContent }) => textContent), ['Боря', 'Аня']);
});

test('Press_TypingOrMenuOrNoServer_ListIsClosed', () => {
  // Arrange
  const { document, isShown, press } = createPanelStand();

  // Act
  press(document.querySelector('#nick') as unknown as Element);
  const typing = isShown();
  press();
  const offline = isShown(false);
  press();
  document.body.classList.add('menu');
  const covered = isShown();
  document.body.classList.remove('menu');
  const later = isShown();

  // Assert
  assert.deepEqual([typing, offline, covered, later], [false, false, false, false]);
});

test('Welcome_BackToSameBattle_CountsKillsAndKnowsItself', () => {
  // Arrange
  const stand = enter();

  // Act
  stand.tell({ type: 'welcome', id: 1, back: true, people: [{ id: 1, name: 'Боря', bot: false, kills: 2 }, { id: 2, name: 'Аня', bot: false, kills: 1 }] });

  // Assert
  assert.deepEqual(stand.roster.table().groups[0]!.members.map(({ name, own, kills }) => [name, own, kills]), [['Боря', true, 2], ['Аня', false, 1]]);
});
