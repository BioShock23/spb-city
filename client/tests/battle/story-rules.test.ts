import assert from 'node:assert/strict';
import { test } from 'node:test';

import { inviteLink, otherSide } from '../../src/battle/story/passage.ts';
import { campPlace, chooseScreen, describeNews, describeTable, formatClock, lookAt, plural, wayBack } from '../../src/battle/story/rules.ts';
import type { Point } from '../../src/battle/bots/ground.ts';
import type { ScreenFacts, ScreenName } from '../../src/battle/story/rules.ts';
import type { Phase, Round } from '../../src/net/protocol.ts';

const PLAYING: ScreenFacts = { ready: true, phase: 'fight', result: null, jumped: true, mode: 'walk', falling: false, waited: 0, seeking: false, refused: null, watching: false };
const OUT = { result: { place: 7, kills: 1 } };

for (const [name, facts, screen] of [
  ['NoServerYet', { ready: false, seeking: true, waited: 100 }, 'seek'],
  ['ConnectionJustLost', { ready: false, waited: 100 }, 'lost'],
  ['ServerSilentForLong', { ready: false, waited: 60000 }, 'offline'],
  ['ServerIsFull', { ready: false, refused: 'full' }, 'full'],
  ['OldPage', { ready: false, refused: 'version' }, 'outdated'],
  ['WelcomedWithoutRound', { phase: null }, 'seek'],
  ['Gathering', { phase: 'gathering' }, 'gathering'],
  ['InPlane', { phase: 'flight', jumped: false }, 'plane'],
  ['JumpedDuringFlight', { phase: 'flight', mode: 'glide' }, 'air'],
  ['StillInAirWhenFightStarts', { mode: 'glide' }, 'air'],
  ['OnGround', {}, 'fight'],
  ['JustOut', { ...OUT, falling: true }, 'fall'],
  ['OutForAWhile', OUT, 'defeat'],
  ['OutAndWatching', { ...OUT, watching: true }, 'watch'],
  ['WatchingWhenBattleEnds', { ...OUT, watching: true, phase: 'over' }, 'over'],
  ['Won', { result: { place: 1, kills: 3 }, phase: 'over', falling: true }, 'victory'],
] as [name: string, facts: Partial<ScreenFacts>, screen: ScreenName][]) {
  test(`ChooseScreen_${name}_Is${screen[0].toUpperCase()}${screen.slice(1)}`, () => {
    // Act
    const chosen = chooseScreen({ ...PLAYING, ...facts });

    // Assert
    assert.equal(chosen, screen);
  });
}

test('FormatClock_PartsOfSecondAndPast_RoundsUpAndStopsAtZero', () => {
  // Act
  const clocks = [61001, 9000, 1, -500].map(formatClock);

  // Assert
  assert.deepEqual(clocks, ['1:02', '0:09', '0:01', '0:00']);
});

test('Plural_TeensAndTens_FollowRussianRules', () => {
  // Act
  const forms = [1, 3, 5, 11, 12, 21, 22, 0].map((count) => plural(count, 'one', 'few', 'many'));

  // Assert
  assert.deepEqual(forms, ['one', 'few', 'many', 'many', 'many', 'one', 'few', 'many']);
});

test('WayBack_CircleOnTheRight_GivesDistanceToEdgeAndTurnFromView', () => {
  // Arrange
  const player = { x: 0, y: 0, yaw: 0 };

  // Act
  const { meters, turn } = wayBack(player, { x: 100, y: 0, radius: 40 });

  // Assert
  assert.equal(meters, 60);
  assert.equal(turn, Math.PI / 2);
});

test('CampPlace_TwentyFighters_StandApartInsideTheCamp', () => {
  // Arrange
  const camp = { x: 50, y: -20, radius: 18 };

  // Act
  const places = Array.from({ length: 20 }, (_, index) => campPlace(camp, index + 1, () => false));

  // Assert
  const distance = (one: Point, other: Point) => Math.hypot(one.x - other.x, one.y - other.y);
  assert.ok(places.every((place) => distance(place, camp) <= camp.radius));
  assert.ok(places.every((place, index) => places.slice(index + 1).every((other) => distance(place, other) > 1)));
});

test('LookAt_PlaceToTheEast_IsNinetyDegrees', () => {
  // Act
  const yaw = lookAt({ x: 0, y: 0 }, { x: 5, y: 0 });

  // Assert
  assert.equal(yaw, 90);
});

test('DescribeNews_StageWaitsShrinksAndEnds_ChangesKeyOncePerStep', () => {
  // Arrange
  const data = { phase: 'fight' as Phase, zone: { stage: 2, since: 1000, until: 2000 } };

  // Act
  const keys = [0, 999, 1000, 1999, 2000].map((now) => describeNews(data, now)?.key);

  // Assert
  assert.equal(keys[0], keys[1]);
  assert.equal(keys[2], keys[3]);
  assert.notEqual(keys[0], keys[2]);
  assert.equal(keys[4], undefined);
});

test('DescribeTable_FightBeforeAndDuringShrinking_CountsToNextChange', () => {
  // Arrange
  const data = { phase: 'fight', left: 9, fighters: 20, zone: { since: 5000, until: 20000 } } as Round;

  // Act
  const [before, during] = [0, 10000].map((now) => describeTable('fight', { data, now, kills: 2 })!.cells.map(({ value }) => value));

  // Assert
  assert.deepEqual(before, [9, '0:05', 2]);
  assert.deepEqual(during, [9, '0:10', 2]);
});

test('OtherSide_ThereAndBack_KeepsOtherParameters', () => {
  // Arrange
  const city = 'https://game.test/?server=ws://a/play&x=1';

  // Act
  const battle = otherSide(city);

  // Assert
  assert.ok(new URL(battle).searchParams.has('battle'));
  assert.equal(new URL(battle).searchParams.get('server'), 'ws://a/play');
  assert.equal(otherSide(battle), city);
});

test('InviteLink_PageWithOwnPlace_DropsOnlyPlace', () => {
  // Act
  const link = inviteLink('https://game.test/?battle&at=1,2,3&x=1#top');

  // Assert
  assert.equal(link, 'https://game.test/?battle&x=1');
});

test('CampPlace_HousesAlongTheStreet_KeepEveryoneOnTheStreet', () => {
  // Arrange
  const camp = { x: 100, y: 50, radius: 25 };
  const isBlocked = ({ y }: Point) => Math.abs(y - 50) > 8;

  // Act
  const places = Array.from({ length: 20 }, (_, index) => campPlace(camp, index + 1, isBlocked));

  // Assert
  assert.ok(places.every((place) => !isBlocked(place)));
  assert.ok(new Set(places.map(({ x, y }) => `${x.toFixed(1)} ${y.toFixed(1)}`)).size > 15);
});
