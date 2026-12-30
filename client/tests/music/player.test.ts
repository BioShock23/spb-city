import assert from 'node:assert/strict';
import { test } from 'node:test';

import { createPlayer } from '../../src/music/player.ts';
import { createAudio } from '../support/car-audio.ts';
import type { Tune } from '../../src/music/score.ts';

const STEP = 8;
const createTune = (changes: Partial<Tune> = {}): Tune => ({ name: 'storm', pieces: ['a', 'b'], step: STEP, level: 0.5, fade: 3, ending: { piece: 'end', bar: 2 }, ...changes });

const createStand = () => {
  const audio = createAudio();
  globalThis.fetch = (async (file: string) => ({ ok: true, arrayBuffer: async () => ({ file }) })) as unknown as typeof fetch;
  const player = createPlayer(() => ({ audioContext: audio.context, musicOut: audio.destination }));
  const play = async (from: number, to: number, ...asked: Parameters<typeof player.step>) => {
    for (let time = from; time <= to; time += 0.25) {
      audio.context.currentTime = time;
      player.step(...asked);
      await new Promise((resolve) => setImmediate(resolve));
    }
  };
  const nameOf = (file: string) => file.match(/(\w+)\.m4a/)![1];
  const heard = () => audio.nodes.filter(({ kind }) => kind === 'source').map(({ buffer, started }) => [nameOf(buffer.file), started[0]]);
  return { audio, play, heard };
};

test('Player_LongTune_JoinsPiecesInACircleWithoutGaps', async () => {
  // Arrange
  const { play, heard } = createStand();

  // Act
  await play(0, 20, createTune());

  // Assert
  const pieces = heard();
  const begin = pieces[0]![1] as number;
  assert.deepEqual(pieces, [['a', begin], ['b', begin + STEP], ['a', begin + 2 * STEP]]);
});

test('Player_TuneGetsAngrier_TurnsAtTheEndOfThePiece', async () => {
  // Arrange
  const { play, heard } = createStand();
  await play(0, 3, createTune());

  // Act
  await play(3.25, 12, createTune({ pieces: ['c', 'd'] }));

  // Assert
  const [first, second] = heard();
  assert.deepEqual([first![0], second], ['a', ['c', (first![1] as number) + STEP]]);
});

test('Player_CircleStopped_StrikesOnceOnTheBarAndCutsTheRest', async () => {
  // Arrange
  const { audio, play, heard } = createStand();
  await play(0, 3, createTune(), ['end']);

  // Act
  await play(3.25, 14, null, ['end'], true);

  // Assert
  const [first, last, ...rest] = heard();
  const begin = first![1] as number;
  assert.deepEqual([last, rest], [['end', begin + 4], []]);
  assert.equal(audio.nodes.find(({ kind }) => kind === 'gain')!.gain.calls[0]!.at, begin + 4);
});

test('Player_PlayerDied_FadesWithoutStrike', async () => {
  // Arrange
  const { audio, play, heard } = createStand();
  await play(0, 3, createTune(), ['end']);

  // Act
  await play(3.25, 14, null);

  // Assert
  assert.equal(heard().length, 1);
  assert.deepEqual(audio.nodes.find(({ kind }) => kind === 'gain')!.gain.goal, 0);
});

test('Player_FadeOutlastsThePiece_NextPieceFillsIt', async () => {
  // Arrange
  const { play, heard } = createStand();
  await play(0, 7, createTune());

  // Act
  await play(7.25, 14, null);

  // Assert
  const [first, second, ...rest] = heard();
  assert.deepEqual([second, rest], [['b', (first![1] as number) + STEP], []]);
});

test('Player_OnceTune_DoesNotRepeat', async () => {
  // Arrange
  const { play, heard } = createStand();

  // Act
  await play(0, 30, createTune({ pieces: ['a'], once: true }));

  // Assert
  assert.equal(heard().length, 1);
});
