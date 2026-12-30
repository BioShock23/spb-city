import assert from 'node:assert/strict';
import { test } from 'node:test';

import { createRound } from '../../src/battle/round.ts';
import type { BattleRound } from '../../src/battle/round.ts';
import type { ServerMessage } from '../../src/net/protocol.ts';

const circle = (radius: number) => ({ x: 0, y: 0, radius });
const tell = (round: BattleRound, stage: number, from: number) => round.receive({ type: 'round', phase: 'fight', zone: { stage, from: circle(from), to: circle(from / 2), since: 0, until: 1, harm: 1 } } as ServerMessage);

for (const [name, radius, tight] of [['Fortress', 210, true], ['District', 600, false]] as [string, number, boolean][])
  test(`Tight_${name}ShrinksToTheEnd_Stays${tight}`, () => {
    // Arrange
    const round = createRound();
    tell(round, 0, radius);

    // Act
    const answers = [1, 0.5, 0.1].map((share, stage) => {
      tell(round, stage + 1, radius * share);
      return round.tight;
    });

    // Assert
    assert.deepEqual(answers, [tight, tight, tight]);
  });
