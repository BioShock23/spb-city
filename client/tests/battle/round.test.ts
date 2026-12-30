import assert from 'node:assert/strict';
import { test } from 'node:test';

import { createRound } from '../../src/battle/round.ts';
import type { Round, ServerMessage } from '../../src/net/protocol.ts';

const createMessage = (changes: Partial<Round> = {}): ServerMessage => ({
  type: 'round', phase: 'fight', until: 9000, place: 'Сенная', camp: { x: 0, y: 0, radius: 20 },
  flight: { x: -900, y: 0, height: 300, vx: 50, vy: 0, since: 1000, until: 11000 },
  zone: { stage: 1, from: { x: 0, y: 0, radius: 600 }, to: { x: 100, y: 0, radius: 200 }, since: 2000, until: 4000, harm: 2 },
  fighters: 20, left: 20, waiting: 0, ...changes,
});

const createStand = (changes?: Partial<Round>) => {
  const round = createRound();
  round.receive({ type: 'welcome', id: 5 } as ServerMessage);
  round.receive(createMessage(changes));
  return round;
};

test('Circle_BeforeDuringAndAfterShrinking_GoesFromOneToAnother', () => {
  // Arrange
  const round = createStand();

  // Act
  const seen = [0, 3000, 9000].map(round.circle);

  // Assert
  assert.deepEqual(seen, [{ x: 0, y: 0, radius: 600 }, { x: 50, y: 0, radius: 400 }, { x: 100, y: 0, radius: 200 }]);
});

test('IsOutside_OnlyDuringFight_ComparesWithCurrentCircle', () => {
  // Arrange
  const [fight, flight] = [createStand(), createStand({ phase: 'flight' })];
  const spot = { x: 500, y: 0 };

  // Act
  const answers = [fight.isOutside(spot, 0), fight.isOutside(spot, 4000), flight.isOutside(spot, 4000)];

  // Assert
  assert.deepEqual(answers, [false, true, false]);
});

test('Plane_DuringFlight_MovesAlongItsLineAndWaitsAtTheEnds', () => {
  // Arrange
  const round = createStand({ phase: 'flight' });

  // Act
  const line = [0, 3000, 99000].map((now) => round.plane(now)!.x);

  // Assert
  assert.deepEqual(line, [-900, -800, -400]);
  assert.equal(createStand().plane(3000), null);
});

test('Welcome_AfterFinishedRound_ForgetsResults', () => {
  // Arrange
  const round = createStand();
  round.receive({ type: 'placed', id: 5, place: 3, kills: 2 });
  round.receive({ type: 'placed', id: 8, place: 1, kills: 4 });
  const [result, winner] = [round.result, round.winner];

  // Act
  round.receive({ type: 'welcome', id: 6 } as ServerMessage);

  // Assert
  assert.deepEqual([result, winner], [{ place: 3, kills: 2 }, 8]);
  assert.deepEqual([round.result, round.winner, round.phase], [null, 0, null]);
});

test('Welcome_BackToSameBattle_KeepsRoundAndResults', () => {
  // Arrange
  const round = createStand();
  round.receive({ type: 'placed', id: 8, place: 7, kills: 1 });

  // Act
  round.receive({ type: 'welcome', id: 5, back: true } as ServerMessage);

  // Assert
  assert.deepEqual([round.phase, round.isOut(8), round.own], ['fight', true, 5]);
});
