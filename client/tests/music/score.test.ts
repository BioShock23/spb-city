import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { test } from 'node:test';

import { chooseForBattle, piecesAhead } from '../../src/music/score.ts';
import type { BattleFacts } from '../../src/music/score.ts';

const createFacts = (changes: Partial<BattleFacts> = {}): BattleFacts => ({ phase: 'fight', zone: { stage: 1, since: 1000, until: 3000 }, now: 1500, out: false, ...changes });
const nameOf = (facts: Partial<BattleFacts>) => chooseForBattle(createFacts(facts)).play?.name ?? null;

test('Choose_EveryPhase_PlaysItsOwnTune', () => {
  // Act
  const names = (['gathering', 'flight', 'fight', 'over', null] as const).map((phase) => nameOf({ phase }));

  // Assert
  assert.deepEqual(names, ['wait', 'flight', 'storm', null, null]);
});

test('Choose_CircleStands_LeavesRoomUntilItShrinks', () => {
  // Act
  const choice = chooseForBattle(createFacts({ now: 200 }));

  // Assert
  assert.deepEqual(choice, { play: null, room: 800 });
});

test('Choose_CircleAfterCircle_NeverGetsCalmerAndEndsWithTheAngriest', () => {
  // Arrange
  const moments = [1, 2, 3, 4, 5].flatMap((stage) => [1000, 2500].map((now) => ({ zone: { stage, since: 1000, until: 3000 }, now })));

  // Act
  const ends = moments.map((moment) => Number(chooseForBattle(createFacts(moment)).play!.pieces.at(-1)!.split('-')[1]));

  // Assert
  assert.equal(ends[0], 2);
  assert.equal(ends.at(-1), 9);
  for (const half of [0, 1]) {
    const line = ends.filter((_, index) => index % 2 === half);
    assert.deepEqual(line, [...line].sort((a, b) => a - b));
  }
});

test('Choose_QuietCircle_FadesAndLoudOneEndsWithStrike', () => {
  // Act
  const endings = [1, 5].map((stage) => chooseForBattle(createFacts({ zone: { stage, since: 1000, until: 3000 } })).play!.ending?.piece);

  // Assert
  assert.deepEqual(endings, [undefined, 'storm-end']);
});

test('Choose_LastCircleClosed_KeepsPlaying', () => {
  // Act
  const name = nameOf({ zone: { stage: 5, since: 1000, until: 3000 }, now: 9000 });

  // Assert
  assert.equal(name, 'storm');
});

test('Choose_PlayerIsOut_IsSilentButNextGatheringPlays', () => {
  // Act
  const names = (['flight', 'fight', 'gathering'] as const).map((phase) => nameOf({ phase, out: true }));

  // Assert
  assert.deepEqual(names, [null, null, 'wait']);
});

test('PiecesAhead_BeforeShrinking_HoldEverythingItWillNeed', () => {
  // Arrange
  const zone = { stage: 2, since: 1000, until: 3000 };

  // Act
  const ahead = piecesAhead(createFacts({ zone, now: 0 }));

  // Assert
  for (const now of [1000, 2900]) {
    const { pieces, ending } = chooseForBattle(createFacts({ zone, now })).play!;
    for (const piece of [...pieces, ...(ending ? [ending.piece] : [])]) assert.ok(ahead.includes(piece), piece);
  }
});

test('Pieces_OfEveryTune_HaveFiles', () => {
  // Arrange
  const facts = [{ phase: 'gathering' as const }, { phase: 'flight' as const }, ...[1, 2, 3, 4, 5].map((stage) => ({ zone: { stage, since: 1, until: 2 } }))].map(createFacts);

  // Act
  const pieces = facts.flatMap((one) => [...(chooseForBattle(one).play?.pieces ?? []), ...piecesAhead(one)]);

  // Assert
  for (const piece of pieces) assert.ok(existsSync(new URL(`../../sounds/music/${piece}.m4a`, import.meta.url)), piece);
});
