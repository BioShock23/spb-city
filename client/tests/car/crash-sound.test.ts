import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';

import { createAudio } from '../support/car-audio.ts';
import { matchesGolden } from '../support/golden.ts';
import { loadCrashSound } from '../support/subjects/car-crash-sound.ts';
import { createWorld } from '../support/world.ts';
import type { AudioDouble, SoundNode } from '../support/car-audio.ts';
import type { CrashSound } from '../../src/car/crash-sound.ts';

const { abs } = Math;

let audio: AudioDouble;
let crashSound: typeof import('../../src/car/crash-sound.ts');
let sound: CrashSound;
let warnings: string[];

const createSound = (options?: Parameters<typeof createAudio>[0]) => {
  audio = createAudio(options);
  sound = crashSound.createCrashSound(audio.context, audio.destination);
  return sound.ready;
};
const played = () => audio.nodes.filter((node) => node.kind === 'source' && node.started && !node.loop);
const files = () => played().map(({ buffer }) => buffer.file.replace(/^crash-|(-\d)?\.m4a$/g, ''));
const listen = (...hit: Parameters<CrashSound['hit']>) => {
  const before = played().length;
  sound.hit(...hit);
  return played().slice(before);
};
const sum = (sources: SoundNode[]) => sources.reduce((total, source) => total + audio.loudness(source), 0);

beforeEach(async () => {
  createWorld();
  warnings = [];
  console.warn = (message: string) => warnings.push(message);
  crashSound = await loadCrashSound();
  await createSound();
});

test('Create_AllFilesPresent_LoadsClipsAndStartsSilentSkid', () => {
  // Act
  const [skid] = audio.sources('car-loops.m4a');

  // Assert
  assert.equal(audio.requested.length, 14);
  assert.deepEqual([skid.loop, skid.loopStart, skid.loopEnd, skid.started, audio.loudness(skid)], [true, 0.5258, 0.5258 + 3.05002, [0, 0.5258], 0]);
  assert.deepEqual(warnings, []);
});

test('Create_FileMissing_WarnsAndPlaysTheRest', async () => {
  // Arrange
  await createSound({ missing: ['crash-glass-1.m4a', 'crash-glass-2.m4a', 'crash-glass-3.m4a'] });
  await new Promise(setImmediate);

  // Act
  sound.hit(1);

  // Assert
  assert.equal(warnings.length, 1);
  assert.deepEqual(files(), ['big', 'mid', 'big']);
});

test('Hit_BeforeLoaded_IsSilent', () => {
  // Arrange
  createSound();

  // Act
  sound.hit(1);

  // Assert
  assert.equal(played().length, 0);
});

for (const [name, power, expected] of [['Light', 0.35, ['big', 'mid']], ['Heavy', 0.45, ['big', 'mid', 'big']], ['Breaking', 0.46, ['big', 'mid', 'big', 'glass']]] as const)
  test(`Hit_${name}_PlaysItsLayers`, () => {
    // Act
    sound.hit(power);

    // Assert
    assert.deepEqual(files(), expected);
  });

test('Hit_Stronger_IsLouder', () => {
  // Arrange
  const weak = sum(listen(0.1));

  // Act
  const strong = sum(listen(1));

  // Assert
  assert.ok(strong > weak * 4);
});

test('Hit_Farther_IsQuieterAndDuller', () => {
  // Arrange
  const [near] = listen(1, { nearness: 1 });

  // Act
  const [, crunch] = listen(1, { nearness: 0.2 });

  // Assert
  assert.ok(audio.loudness(crunch) < audio.loudness(near) * 0.2);
  assert.equal(audio.tone(crunch), 900 + 17000 * 0.2 * 0.2);
});

test('Hit_FromSide_ShiftsSoundToThatSide', () => {
  // Act
  const [source] = listen(0.5, { side: -1 });

  // Assert
  assert.equal(audio.path(source).find(({ kind }) => kind === 'panner')!.pan.value, -0.7);
});

test('Hit_AnyLayer_GoesThroughLimiter', () => {
  // Act
  sound.hit(1);

  // Assert
  assert.ok(played().every((source) => audio.path(source).at(-2)!.kind === 'compressor' && audio.path(source).at(-1) === audio.destination));
});

test('Create_Limiter_CatchesLoudPeaksFast', () => {
  // Act
  const { threshold, knee, ratio, attack, release } = audio.nodes.find(({ kind }) => kind === 'compressor')!;

  // Assert
  assert.deepEqual([threshold, knee, ratio, attack, release].map(({ value }) => value), [-9, 4, 12, 0.001, 0.12]);
});

test('Hit_ManyTimes_NeverRepeatsPreviousCrunch', () => {
  // Act
  for (let i = 0; i < 40; i++) sound.hit(0.1);

  // Assert
  const crunches = played().map(({ buffer }) => buffer.file).filter((file) => file.includes('mid'));
  assert.equal(new Set(crunches).size, 5);
  assert.ok(crunches.every((file, i: number) => file !== crunches[i - 1]));
});

test('Hit_Glass_FallsSlightlyLater', () => {
  // Arrange
  audio.context.currentTime = 5;

  // Act
  const [weight, , , glass] = listen(1);

  // Assert
  assert.equal(weight.started[0], 5);
  assert.ok(glass.started[0] >= 5.03 && glass.started[0] <= 5.09);
});

test('Hit_DifferentPowers_LayersAsBefore', () => {
  // Act
  const layers = [[0.04], [0.3, { nearness: 0.5, side: 1 }], [0.4], [0.7, { nearness: 0.8 }], [1]].map((hit) => listen(...(hit as Parameters<CrashSound['hit']>)).map((source) => [source.buffer.file, audio.loudness(source), audio.tone(source), source.playbackRate.value, source.started[0]]));

  // Assert
  matchesGolden('car/crash-sound', layers);
});

test('Skid_Level_ChangesSkidLoudness', () => {
  // Arrange
  const [skid] = audio.sources('car-loops.m4a');

  // Act
  sound.skid(0.3);

  // Assert
  assert.ok(abs(audio.loudness(skid) - 0.3) < 1e-9);
});
