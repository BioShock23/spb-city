import assert from 'node:assert/strict';
import { test } from 'node:test';

import { createPoliceStand } from '../support/police-stand.ts';
import type { Man } from '../../src/people/targets.ts';

for (const [strangers, level] of [[1, 1], [2, 1], [3, 2], [5, 2], [6, 3], [9, 3], [10, 4], [14, 4], [15, 5], [40, 5]])
  test(`Witness_${strangers}PeopleShot_Gives${level}Stars`, async () => {
    // Arrange
    const stand = await createPoliceStand();

    // Act
    stand.attack('person', strangers);

    // Assert
    assert.equal(stand.police.state.level, level);
  });

test('Witness_NobodyHit_DoesNotStartWanted', async () => {
  // Arrange
  const stand = await createPoliceStand();

  // Act
  stand.attack('person', 0);

  // Assert
  assert.equal(stand.police.state.level, 0);
});

test('Witness_ScaredPeople_CountsHalf', async () => {
  // Arrange
  const stand = await createPoliceStand();

  // Act
  const levels = Array.from({ length: 5 }, () => {
    stand.attack('scared');
    return stand.police.state.level;
  });

  // Assert
  assert.deepEqual(levels, [1, 1, 1, 1, 2]);
});

const withCop = async (options?: Parameters<typeof createPoliceStand>[0]) => {
  const stand = await createPoliceStand(options);
  stand.attack('person');
  stand.runUntil(() => stand.alive().length > 0);
  return stand;
};

test('Witness_PoliceShot_RaisesToTwoStarsAtOnce', async () => {
  // Arrange
  const stand = await withCop();

  // Act
  stand.police.witness(new Set([stand.figure(stand.alive()[0])]) as unknown as Set<Man>, new Set());

  // Assert
  assert.equal(stand.police.state.level, 2);
});

test('Witness_PoliceShotWithTwoStars_CountsAsTwoPeople', async () => {
  // Arrange
  const stand = await withCop();
  stand.attack('person', 3);
  const cop = new Set([stand.figure(stand.alive()[0])]) as unknown as Set<Man>;

  // Act
  stand.police.witness(cop, new Set());

  // Assert
  assert.equal(stand.police.state.level, 3);
});

test('Witness_LeavingPoliceShot_GivesTwoStars', async () => {
  // Arrange
  const stand = await withCop();
  const [cop] = stand.alive();
  stand.town.blind = true;
  stand.player.x += 50;
  stand.runUntil(() => stand.police.state.unseen > 15.9);
  Object.assign(stand.player, { x: cop.x, y: cop.y + 10 });
  stand.runUntil(() => stand.police.state.level === 0);

  // Act
  stand.police.witness(new Set([stand.figure(cop)]) as unknown as Set<Man>, new Set());

  // Assert
  assert.equal(stand.police.state.level, 2);
});

test('Witness_PoliceOnlyScared_KeepsOneStar', async () => {
  // Arrange
  const stand = await withCop();
  const cop = new Set([stand.figure(stand.alive()[0])]) as unknown as Set<Man>;

  // Act
  stand.police.witness(cop, cop);

  // Assert
  assert.equal(stand.police.state.level, 1);
});

for (const [mode, level] of [['walk', 1], ['roof', 1], ['top', 1], ['car', 1], ['fly', 0], ['boat', 0]])
  test(`Witness_InMode_${mode}_Gives${level}Stars`, async () => {
    // Arrange
    const stand = await createPoliceStand({ mode });

    // Act
    stand.attack('person');

    // Assert
    assert.equal(stand.police.state.level, level);
  });

test('Witness_DeadPlayer_DoesNotStartWanted', async () => {
  // Arrange
  const stand = await createPoliceStand();
  stand.town.health.state.dead = 2;

  // Act
  stand.attack('person');

  // Assert
  assert.equal(stand.police.state.level, 0);
});

for (const [level, seconds] of [[1, 16], [2, 20], [3, 24], [4, 28], [5, 32]])
  test(`Hiding_With${level}Stars_EndsWantedAfter${seconds}Seconds`, async () => {
    // Arrange
    const stand = await createPoliceStand();
    stand.town.blind = true;
    stand.wantedLevel(level);

    // Act
    stand.run(seconds - 0.2);
    const before = stand.police.state.level;
    stand.run(0.4);

    // Assert
    assert.equal(before, level);
    assert.equal(stand.police.state.level, 0);
  });

test('Hiding_NewCrime_StartsCountdownAgain', async () => {
  // Arrange
  const stand = await createPoliceStand();
  stand.town.blind = true;
  stand.attack('person');
  stand.run(15);

  // Act
  stand.attack('person');
  stand.run(15);

  // Assert
  assert.equal(stand.police.state.level, 1);
});

test('Witness_AfterEscape_StartsFromOneStar', async () => {
  // Arrange
  const stand = await createPoliceStand();
  stand.town.blind = true;
  stand.wantedLevel(2);
  stand.run(21);

  // Act
  stand.attack('person');

  // Assert
  assert.equal(stand.police.state.level, 1);
});

test('SeenByPolice_LongTime_KeepsWanted', async () => {
  // Arrange
  const stand = await withCop();
  stand.runUntil(() => stand.alive().some((cop) => cop.aiming));

  // Act
  stand.run(30);

  // Assert
  assert.equal(stand.police.state.level, 1);
  assert.ok(stand.police.state.unseen < 1);
});

test('OpenMenu_WhileHiding_StopsCountdown', async () => {
  // Arrange
  const stand = await createPoliceStand();
  stand.town.blind = true;
  stand.attack('person');
  stand.document.body.classList.add('menu');

  // Act
  stand.run(30);

  // Assert
  assert.equal(stand.police.state.level, 1);
});

test('Death_JustHappened_KeepsWantedWhileScreenDarkens', async () => {
  // Arrange
  const stand = await withCop();

  // Act
  stand.town.health.state.dead = 1.7;
  stand.run(0.1);

  // Assert
  assert.equal(stand.police.state.level, 1);
  assert.ok(stand.cops().length > 0);
});

test('Death_ScreenIsDark_ClearsWantedAndHidesPolice', async () => {
  // Arrange
  const stand = await withCop();
  const figure = stand.figure(stand.alive()[0]);

  // Act
  stand.town.health.state.dead = 1.5;
  stand.run(0.1);

  // Assert
  assert.equal(stand.police.state.level, 0);
  assert.equal(stand.cops().length, 0);
  assert.ok(figure.height < -50);
});

const starsOn = ({ document }: { document: Document }) => document.querySelectorAll('#wanted svg.on').length;

test('Stars_NoCrime_AreHidden', async () => {
  // Arrange
  const stand = await createPoliceStand();

  // Act
  stand.run(0.1);

  // Assert
  assert.equal(stand.document.querySelector('#wanted')!.classList.contains('on'), false);
  assert.equal(stand.document.querySelectorAll('#wanted svg').length, 5);
});

test('Stars_LevelGrows_LightsAndMarksOnlyNewStars', async () => {
  // Arrange
  const stand = await createPoliceStand();
  stand.attack('person');
  stand.run(0.1);

  // Act
  stand.attack('person', 5);
  stand.run(0.1);

  // Assert
  assert.equal(stand.document.querySelector('#wanted')!.classList.contains('on'), true);
  assert.equal(starsOn(stand), 3);
  assert.deepEqual([...stand.document.querySelectorAll('#wanted svg')].map((star) => star.classList.contains('new')), [false, true, true, false, false]);
});

test('Stars_WantedEnds_GoOut', async () => {
  // Arrange
  const stand = await createPoliceStand();
  stand.town.blind = true;
  stand.attack('person');

  // Act
  stand.run(17);

  // Assert
  assert.equal(starsOn(stand), 0);
  assert.equal(stand.document.querySelector('#wanted')!.classList.contains('on'), false);
});

test('Stars_PlayerUnseenForThreeSeconds_ShowThatPoliceLostHim', async () => {
  // Arrange
  const stand = await createPoliceStand();
  const lost = () => stand.document.querySelector('#wanted')!.classList.contains('lost');
  stand.town.blind = true;
  stand.attack('person');

  // Act
  stand.run(2.9);
  const early = lost();
  stand.run(0.2);

  // Assert
  assert.equal(early, false);
  assert.equal(lost(), true);
});

test('Stars_LevelChanges_AreAnnouncedToScreenReader', async () => {
  // Arrange
  const stand = await createPoliceStand();

  // Act
  stand.wantedLevel(3);
  stand.run(0.1);

  // Assert
  const wanted = stand.document.querySelector('#wanted')!;
  assert.equal(wanted.getAttribute('role'), 'status');
  assert.match(wanted.getAttribute('aria-label')!, /3/);
});
