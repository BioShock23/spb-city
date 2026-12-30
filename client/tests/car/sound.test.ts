import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';

import { createAudio } from '../support/car-audio.ts';
import { matchesGolden } from '../support/golden.ts';
import { loadCarSound } from '../support/subjects/car-sound.ts';
import { createWorld } from '../support/world.ts';
import type { WorldClock } from '../support/world.ts';
import type { AudioDouble } from '../support/car-audio.ts';
import type { CarSound } from '../../src/car/sound.ts';

const { abs } = Math;
const LOOPS = { horn: 0.19, slide: 0.5258, handbrakeSlide: 3.77583, burnout: 5.07583, road: 7.22583 };
const QUIET = { rpm: 900, load: 0, speed: 0, slide: 0, spin: 0, braking: false, wet: 0, honk: false, inside: false };

let clock: WorldClock;
let audio: AudioDouble;
let carSound: typeof import('../../src/car/sound.ts');
let sound: CarSound;
let warnings: string[];

const createSound = (options?: Parameters<typeof createAudio>[0]) => {
  audio = createAudio(options);
  sound = carSound.createCarSound(audio.context, audio.destination);
  return sound.ready;
};
const startWarm = async () => {
  await createSound();
  sound.start();
  audio.context.currentTime = 10;
};
const loop = (name: string) => audio.sources('car-loops.m4a').find(({ started }) => started[1] === LOOPS[name as keyof typeof LOOPS])!;
const noise = (name: string, state: object) => {
  sound.update({ ...QUIET, ...state });
  return audio.loudness(loop(name));
};
const gearsPlayed = () => audio.nodes.filter((node) => node.buffer?.file.startsWith('car-gear')).map(({ buffer }) => buffer.file);
const motor = () => {
  const node = audio.motor();
  return { rpm: node.parameters.get('rpm')!.goal, load: node.parameters.get('load')!.goal };
};

beforeEach(async () => {
  ({ clock } = createWorld());
  warnings = [];
  console.warn = (message: string) => warnings.push(message);
  carSound = await loadCarSound();
});

test('Create_AllFilesPresent_LoadsThemFromFolder', async () => {
  // Act
  await createSound();

  // Assert
  assert.deepEqual(audio.requested.toSorted(), ['car-engine.json', 'car-engine.m4a', 'car-gear-1.m4a', 'car-gear-2.m4a', 'car-gear-3.m4a', 'car-gear-4.m4a', 'car-handbrake.m4a', 'car-loops.json', 'car-loops.m4a', 'car-start.m4a'].map((file) => `sounds/${file}`));
  assert.deepEqual(warnings, []);
});

test('Start_BeforeLoaded_DoesNothing', () => {
  // Arrange
  createSound();

  // Act
  sound.start();

  // Assert
  assert.equal(sound.running, false);
});

test('Start_FileMissing_WarnsAndStaysSilent', async () => {
  // Arrange
  await createSound({ missing: ['car-loops.json'] });

  // Act
  sound.start();

  // Assert
  assert.equal(sound.running, false);
  assert.equal(warnings.length, 1);
});

test('Start_Loaded_RunsMotorLoopsAndIgnitionOnce', async () => {
  // Arrange
  await createSound();

  // Act
  sound.start();
  sound.start();

  // Assert
  assert.equal(sound.running, true);
  assert.deepEqual(audio.sources('car-loops.m4a').map(({ started, loop }) => [started[1], loop]), Object.values(LOOPS).map((at) => [at, true]));
  assert.deepEqual([audio.sources('car-start.m4a').length, audio.nodes.filter(({ kind }) => kind === 'worklet').length], [1, 1]);
});

test('Start_Loops_RepeatOnlyTheirPartOfRecording', async () => {
  // Arrange
  await createSound();

  // Act
  sound.start();

  // Assert
  const { loopStart, loopEnd } = loop('burnout');
  assert.deepEqual([loopStart, loopEnd], [5.07583, 5.07583 + 1.95]);
});

test('Start_Ignition_MotorFadesInAfterStarter', async () => {
  // Arrange
  await createSound();
  audio.context.currentTime = 5;

  // Act
  sound.start();

  // Assert
  const fading = audio.path(audio.motor()).find((node) => node.gain?.calls.length === 2)!;
  assert.deepEqual(fading.gain.calls.map(({ value, at }) => [value, at]), [[0, 5], [1, 5.4]]);
});

for (const [age, rpm] of [[0, 1000], [0.45, 2150], [0.75, 3500], [2.4, 1300], [2.7, 1100], [3.5, 900]] as const)
  test(`Update_${age}SecondsAfterStart_MotorRevsAt${rpm}`, async () => {
    // Arrange
    await createSound();
    sound.start();
    audio.context.currentTime = age;

    // Act
    sound.update(QUIET);

    // Assert
    assert.ok(abs(motor().rpm - rpm) < 1e-6, String(motor().rpm));
  });

test('Update_GasDuringIgnition_TakesHigherRpm', async () => {
  // Arrange
  await createSound();
  sound.start();
  audio.context.currentTime = 0.75;

  // Act
  sound.update({ ...QUIET, rpm: 5000 });

  // Assert
  assert.equal(motor().rpm, 5000);
});

test('Update_NotRunning_ChangesNothing', async () => {
  // Arrange
  await createSound();

  // Act
  sound.update({ ...QUIET, honk: true });

  // Assert
  assert.ok(audio.nodes.every((node) => !node.gain?.calls.length));
});

test('Update_Load_IsPassedToMotorWithinLimits', async () => {
  // Arrange
  await startWarm();
  const loads = [-1, 0.4, 3].map((load) => {
    sound.update({ ...QUIET, load });
    return motor().load;
  });

  // Act
  const seen = loads;

  // Assert
  assert.deepEqual(seen, [0, 0.4, 1]);
});

for (const [kind, pause] of [['up', 0.2], ['down', 0.1]] as const)
  test(`Shift_${kind}_ReleasesThrottleFor${pause}`, async () => {
    // Arrange
    await startWarm();
    sound.shift({ kind });
    const loadAfter = (time: number) => {
      audio.context.currentTime = 10 + time;
      sound.update({ ...QUIET, load: 1 });
      return motor().load;
    };

    // Act
    const loads = [loadAfter(pause - 0.01), loadAfter(pause + 0.01)];

    // Assert
    assert.deepEqual(loads, [0, 1]);
  });

test('Shift_ManyTimes_NeverRepeatsPreviousClick', async () => {
  // Arrange
  await startWarm();

  // Act
  for (let i = 0; i < 40; i++) sound.shift({ kind: 'up' });

  // Assert
  const played = gearsPlayed();
  assert.equal(new Set(played).size, 4);
  assert.ok(played.length === 40 && played.every((file, i: number) => file !== played[i - 1]));
});

test('Handbrake_Loaded_PlaysClickWithSlightlyRandomSpeed', async () => {
  // Arrange
  await startWarm();

  // Act
  for (let i = 0; i < 20; i++) sound.handbrake();

  // Assert
  const rates = audio.sources('car-handbrake.m4a').map(({ playbackRate }) => playbackRate.value);
  assert.ok(rates.length === 20 && new Set(rates).size > 10 && rates.every((rate: number) => rate >= 0.96 && rate <= 1.04));
});

test('Handbrake_NotLoaded_DoesNotBreak', () => {
  // Arrange
  createSound();

  // Act
  sound.handbrake();

  // Assert
  assert.equal(audio.sources('car-handbrake.m4a').length, 0);
});

test('Update_Inside_MutesStreetAndRaisesIntake', async () => {
  // Arrange
  await startWarm();
  const listen = (inside: boolean) => {
    sound.update({ ...QUIET, inside, load: 1 });
    return { exhaust: audio.loudness(audio.motor(), 0), intake: audio.loudness(audio.motor(), 1), tone: audio.tone(audio.motor()) };
  };

  // Act
  const [street, cabin] = [listen(false), listen(true)];

  // Assert
  assert.ok(cabin.exhaust < street.exhaust && cabin.intake > street.intake && cabin.tone < street.tone);
});

test('Start_Exhaust_HasBrighterBarkThanIntake', async () => {
  // Arrange
  await createSound();
  sound.start();

  // Act
  const [exhaust, intake] = [0, 1].map((output) => audio.path(audio.motor(), output).filter(({ type }) => type === 'highshelf').map(({ frequency, gain }) => [frequency.value, gain.value]));

  // Assert
  assert.deepEqual([exhaust, intake], [[[250, 5]], []]);
});

test('Update_MoreLoad_OpensEngineTone', async () => {
  // Arrange
  await startWarm();
  const toneAt = (load: number) => {
    sound.update({ ...QUIET, load });
    return audio.tone(audio.motor());
  };

  // Act
  const [coasting, pulling] = [toneAt(0), toneAt(1)];

  // Assert
  assert.ok(abs(coasting - 2100) < 1e-6 && abs(pulling - 3450) < 1e-6);
});

test('Update_CalmRide_HasNoTyreNoise', async () => {
  // Arrange
  await startWarm();

  // Act
  const levels = ['slide', 'handbrakeSlide', 'burnout', 'horn'].map((name) => noise(name, { speed: 15, slide: 0.2, spin: 0.2 }));

  // Assert
  assert.deepEqual(levels, [0, 0, 0, 0]);
});

test('Update_Drift_ScreamsLouderWhenBraking', async () => {
  // Arrange
  await startWarm();
  const drift = { speed: 20, slide: 0.8 };

  // Act
  const [rolling, braking] = [noise('slide', drift), noise('slide', { ...drift, braking: true })];

  // Assert
  assert.ok(rolling > 0.3 && braking > rolling);
});

test('Update_SlideOnSpot_IsSilent', async () => {
  // Arrange
  await startWarm();

  // Act
  const level = noise('slide', { speed: 0, slide: 1, braking: true });

  // Assert
  assert.equal(level, 0);
});

test('Update_WetRoad_QuietsTyresAndRaisesRoad', async () => {
  // Arrange
  await startWarm();
  const drift = { speed: 20, slide: 0.8 };
  const dry = [noise('slide', drift), noise('road', drift)];

  // Act
  const wet = [noise('slide', { ...drift, wet: 1 }), noise('road', { ...drift, wet: 1 })];

  // Assert
  assert.ok(abs(wet[0] / dry[0] - 0.35) < 1e-9 && wet[1] > dry[1] * 1.3);
});

test('Update_WheelspinAtStart_SoundsUntilCarGainsSpeed', async () => {
  // Arrange
  await startWarm();

  // Act
  const [standing, fast] = [noise('burnout', { spin: 1 }), noise('burnout', { spin: 1, speed: 10 })];

  // Assert
  assert.ok(standing > 0.1 && fast === 0);
});

test('Update_FasterRide_RaisesRoadNoise', async () => {
  // Arrange
  await startWarm();

  // Act
  const levels = [0, 10, 20, 32, 60].map((speed) => noise('road', { speed }));

  // Assert
  assert.ok(levels[0] === 0 && levels[1] > 0 && levels[2] > levels[1] && levels[3] > levels[2] && levels[4] === levels[3]);
});

test('Update_Honk_SoundsWhilePressed', async () => {
  // Arrange
  await startWarm();

  // Act
  const levels = [noise('horn', { honk: true }), noise('horn', { honk: true, inside: true }), noise('horn', {})];

  // Assert
  assert.ok(levels[0] > levels[1] && levels[1] > 0 && levels[2] === 0);
});

const STATES = {
  idle: {},
  launch: { rpm: 4000, load: 1, speed: 3, spin: 0.7, slide: 0.5 },
  cruise: { rpm: 3000, load: 0.3, speed: 22, inside: true },
  drift: { rpm: 5000, load: 0.8, speed: 9, slide: 0.45, spin: 0.4 },
  'handbrake-wet': { rpm: 2500, speed: 12, slide: 0.6, spin: 0.5, braking: true, wet: 0.6 },
  stop: { rpm: 1500, speed: 4, slide: 0.7, spin: 0.9, braking: true, inside: true, honk: true },
};
test('Update_TypicalStates_MixAsBefore', async () => {
  // Arrange
  await startWarm();

  // Act
  const mix = Object.entries(STATES).map(([name, state]) => {
    sound.update({ ...QUIET, ...state });
    const noises = Object.keys(LOOPS).map((key) => [key, audio.loudness(loop(key)), audio.tone(loop(key)), loop(key).playbackRate.goal]);
    return { name, motor: motor(), exhaust: audio.loudness(audio.motor(), 0), intake: audio.loudness(audio.motor(), 1), tone: audio.tone(audio.motor()), noises };
  });

  // Assert
  matchesGolden('car/sound-mix', mix);
});

test('Mute_AfterUpdate_SilencesEverything', async () => {
  // Arrange
  await startWarm();
  sound.update({ ...QUIET, honk: true });

  // Act
  sound.mute();

  // Assert
  assert.deepEqual([audio.loudness(loop('horn')), audio.loudness(audio.motor())], [0, 0]);
  assert.equal(sound.running, true);
});

test('Stop_Running_FadesOutThenEndsMotor', async () => {
  // Arrange
  await startWarm();
  sound.update({ ...QUIET, honk: true });
  const node = audio.motor();
  const alive = () => node.processor.process([], [[new Float32Array(1)], [new Float32Array(1)]], { rpm: [900], load: [0] });

  // Act
  sound.stop();
  clock.frame(890);
  const fading = alive();
  clock.frame(20);

  // Assert
  assert.deepEqual([sound.running, fading, alive()], [false, true, false]);
  assert.deepEqual([motor().rpm, motor().load, audio.loudness(node), audio.loudness(loop('horn'))], [260, 0, 0, 0]);
  assert.ok(audio.sources('car-loops.m4a').every(({ stopped }) => stopped === 10.5));
});

test('Stop_NotRunning_DoesNothing', async () => {
  // Arrange
  await createSound();

  // Act
  sound.stop();
  sound.stop();

  // Assert
  assert.equal(sound.running, false);
});

test('Start_AfterStop_RunsNewMotorWithIgnition', async () => {
  // Arrange
  await startWarm();
  const first = audio.motor();
  sound.stop();
  clock.frame(1000);

  // Act
  sound.start();
  audio.context.currentTime = 10.75;
  sound.update(QUIET);

  // Assert
  assert.ok(audio.motor() !== first && sound.running);
  assert.ok(abs(motor().rpm - 3500) < 1e-6);
});
