import assert from 'node:assert/strict';
import { test } from 'node:test';

import { createRadio, LONGEST } from '../../src/music/radio.ts';

const PAUSES = { first: [10_000, 10_000], pause: [60_000, 60_000] } as const;

const createStand = (random = () => 0) => {
  const radio = createRadio({ random, ...PAUSES });
  /** слушает по секунде и отдаёт [секунда, мелодия] на каждую перемену */
  const listen = (from: number, to: number, room: (second: number) => number = () => Infinity) => {
    const changes: [number, string | null][] = [];
    for (let second = from; second <= to; second++) {
      const name = radio.step(second * 1000, room(second))?.name ?? null;
      if (name !== (changes.at(-1)?.[1] ?? null)) changes.push([second, name]);
    }
    return changes;
  };
  return { listen };
};

test('Radio_CalmCity_PlaysShortTunesWithLongPauses', () => {
  // Act
  const changes = createStand().listen(0, 115);

  // Assert
  assert.deepEqual(changes, [[10, 'lull-1'], [52, null], [112, 'lull-2']]);
});

test('Radio_ManyTunes_NeverRepeatsTheLastOne', () => {
  // Arrange
  let seed = 7;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

  // Act
  const names = createStand(random).listen(0, 6000).map(([, name]) => name).filter(Boolean);

  // Assert
  assert.ok(new Set(names).size === 5 && names.length > 20);
  assert.ok(names.every((name, index) => name !== names[index - 1]));
});

test('Radio_TroubleBegins_StopsAndWaitsForFullPause', () => {
  // Act
  const changes = createStand().listen(0, 90, (second) => (second >= 15 && second < 20 ? 0 : Infinity));

  // Assert
  assert.deepEqual(changes, [[10, 'lull-1'], [15, null], [75, 'lull-2']]);
});

test('Radio_NotEnoughRoom_StaysSilent', () => {
  // Act
  const changes = createStand().listen(0, 60, () => LONGEST - 1);

  // Assert
  assert.deepEqual(changes, []);
});
