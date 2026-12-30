import assert from 'node:assert/strict';
import { test } from 'node:test';

import { adviseCar } from '../../src/battle/garage/advice.ts';
import { createRound } from '../../src/battle/round.ts';
import type { BattleRound } from '../../src/battle/round.ts';
import type { Phase, ServerMessage } from '../../src/net/protocol.ts';

const FROM = { x: 0, y: 0, radius: 600 };
const TO = { x: 0, y: 0, radius: 200 };
const SINCE = 100000;

const roundIn = (phase: Phase) => {
  const round = createRound();
  round.receive({ type: 'welcome', id: 1 } as ServerMessage);
  round.receive({ type: 'round', phase, zone: { stage: 0, from: FROM, to: TO, since: SINCE, until: SINCE + 60000, harm: 1 } } as ServerMessage);
  return round;
};

for (const [name, phase, x, now, hurry] of [
  ['FarFromNextCircleBeforeShrinking', 'fight', 500, SINCE - 10000, true],
  ['FarFromNextCircleLongBefore', 'fight', 500, SINCE - 90000, false],
  ['CloseToNextCircle', 'fight', 250, SINCE - 10000, false],
  ['InsideNextCircle', 'fight', 50, SINCE + 10000, false],
  ['OutsideCircle', 'fight', 620, 0, true],
  ['InPlane', 'flight', 500, SINCE - 10000, false],
] as [name: string, phase: Phase, x: number, now: number, hurry: boolean][])
  test(`Advise_${name}_${hurry ? 'Hurries' : 'ShowsOnlyNearby'}`, () => {
    // Arrange
    const round = roundIn(phase);

    // Act
    const advice = adviseCar(round, { x, y: 0 }, now);

    // Assert
    assert.deepEqual(advice, hurry ? { reach: 300, hurry } : { reach: 70, hurry });
  });

for (const [name, act] of [['Gathering', () => roundIn('gathering')], ['Defeated', () => {
  const round = roundIn('fight');
  round.receive({ type: 'placed', id: 1, place: 5, kills: 0 });
  return round;
}]] as [name: string, act: () => BattleRound][])
  test(`Advise_${name}_ShowsNoCars`, () => {
    // Arrange
    const round = act();

    // Act
    const { reach } = adviseCar(round, { x: 620, y: 0 }, SINCE);

    // Assert
    assert.equal(reach, 0);
  });
