import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';

import { createAudio, renderMotor } from '../support/car-audio.ts';
import { matchesGolden } from '../support/golden.ts';
import { loadEngineSound } from '../support/subjects/car-engine-sound.ts';
import { createRandom, createWorld } from '../support/world.ts';
import type { AudioDouble, SoundNode } from '../support/car-audio.ts';
import type { Engine } from '../../src/car/engine-sound.ts';

const { abs, max } = Math;
const RATE = 8000;
const SILENCE = [0, 0, 0, 0];

let audio: AudioDouble;
let engineSound: typeof import('../../src/car/engine-sound.ts');

/** Каждому банку своя секунда записи: 30 тактов на 1200 об/мин и столько же на 3600 об/мин. */
const createCycles = () => Object.fromEntries(['exhaustLoad', 'exhaustCoast', 'intakeLoad', 'intakeCoast'].map((name, bank) => {
  const from = bank * 5 + 0.5;
  const run = (start: number, period: number) => Array.from({ length: 31 }, (_, i) => start + i * period);
  return [name, [run(from, 0.1), run(from + 3.2, 0.1 / 3)]];
}));

const createBuffer = (soundOf: (bank: number, time: number) => number) => {
  const samples = Float32Array.from({ length: RATE * 21 }, (_, i) => soundOf(Math.min(3, Math.floor(i / RATE / 5)), i / RATE));
  return { getChannelData: () => samples } as unknown as AudioBuffer;
};
const createLevels = (...levels: number[]) => createBuffer((bank: number) => levels[bank]);

const createMotor = async (buffer: AudioBuffer, cycles = createCycles()) => {
  await engineSound.prepare(audio.context);
  return engineSound.createEngine(audio.context, buffer, cycles);
};
const render = (motor: Engine, options?: object) => renderMotor((motor.node as unknown as SoundNode).processor, { rpm: 1213, load: 1, blocks: 60, ...options });
const loudest = (samples: number[]) => samples.reduce((most: number, sample: number) => max(most, abs(sample)), 0);
const power = (samples: number[]) => Math.sqrt(samples.reduce((sum: number, sample: number) => sum + sample * sample, 0) / samples.length);

beforeEach(async () => {
  createWorld();
  audio = createAudio({ sampleRate: RATE });
  engineSound = await loadEngineSound();
});

test('Prepare_AnyContext_ReleasesTemporaryLink', async () => {
  // Act
  await engineSound.prepare(audio.context);

  // Assert
  assert.equal(audio.blobs.size, 0);
});

test('Prepare_ProcessorFails_ReleasesLinkAndReportsError', async () => {
  // Arrange
  audio.context.audioWorklet.addModule = async () => {
    throw new Error('не вышло');
  };

  // Act
  const preparing = engineSound.prepare(audio.context);

  // Assert
  await assert.rejects(preparing, /не вышло/);
  assert.equal(audio.blobs.size, 0);
});

test('CreateEngine_Ready_GivesTwoMonoOutputsAndControls', async () => {
  // Act
  const motor = await createMotor(createLevels(1, 1, 1, 1));

  // Assert
  assert.deepEqual([(motor.node as unknown as { options: AudioWorkletNodeOptions }).options.numberOfInputs, (motor.node as unknown as { options: AudioWorkletNodeOptions }).options.numberOfOutputs, (motor.node as unknown as { options: AudioWorkletNodeOptions }).options.outputChannelCount], [0, 2, [1, 1]]);
  assert.deepEqual([motor.rpm.value, motor.load.value], [900, 0]);
});

test('Process_BeforeSamplesArrive_IsSilentButAlive', async () => {
  // Arrange
  const motor = await createMotor(createLevels(1, 1, 1, 1));
  const Fresh = (motor.node as unknown as SoundNode).processor.constructor as new () => SoundNode['processor'];

  // Act
  const { exhaust, intake, alive } = renderMotor(new Fresh(), { rpm: 1213, load: 1, blocks: 2 });

  // Assert
  assert.deepEqual([loudest(exhaust), loudest(intake), alive], [0, 0, true]);
});

test('Stop_WorkingMotor_EndsProcessor', async () => {
  // Arrange
  const motor = await createMotor(createLevels(1, 1, 1, 1));
  const before = render(motor);

  // Act
  motor.stop();

  // Assert
  const after = render(motor);
  assert.deepEqual([before.alive, after.alive, loudest(after.exhaust)], [true, false, 0]);
});

const BANKS: [name: string, load: number, bank: number, output: 'exhaust' | 'intake'][] = [['FullLoad', 1, 0, 'exhaust'], ['Coasting', 0, 1, 'exhaust'], ['FullLoad', 1, 2, 'intake'], ['Coasting', 0, 3, 'intake']];
for (const [name, load, bank, output] of BANKS)
  test(`Process_${name}_TakesOnlyItsRecordingFor_${output}`, async () => {
    // Arrange
    const own = await createMotor(createLevels(...SILENCE.with(bank, 1)));
    const others = await createMotor(createLevels(...[1, 1, 1, 1].with(bank, 0)));

    // Act
    const [present, absent] = [render(own, { load })[output], render(others, { load })[output]];

    // Assert
    assert.ok(loudest(present) > 0.1 && loudest(absent) < 1e-9);
  });

test('Process_HalfLoad_MixesBothRecordings', async () => {
  // Arrange
  const motor = await createMotor(createLevels(1, 0, 0, 1));

  // Act
  const { exhaust, intake } = render(motor, { load: 0.5 });

  // Assert
  assert.ok(loudest(exhaust) > 0.1 && loudest(intake) > 0.1);
});

for (const [name, given, limit] of [['AboveOne', 3, 1], ['BelowZero', -2, 0]] as const)
  test(`Process_Load${name}_IsLimited`, async () => {
    // Arrange
    const [first, second] = [await createMotor(createLevels(1, 0.5, 1, 0.5)), await createMotor(createLevels(1, 0.5, 1, 0.5))];
    Math.random = createRandom(5);
    const extreme = render(first, { load: given });
    Math.random = createRandom(5);

    // Act
    const limited = render(second, { load: limit });

    // Assert
    assert.deepEqual(extreme, limited);
  });

test('Process_RpmBelow200_SoundsLike200', async () => {
  // Arrange
  const [first, second] = [await createMotor(createLevels(1, 1, 1, 1)), await createMotor(createLevels(1, 1, 1, 1))];
  Math.random = createRandom(5);
  const zero = render(first, { rpm: 0 });
  Math.random = createRandom(5);

  // Act
  const lowest = render(second, { rpm: 200 });

  // Assert
  assert.deepEqual(zero, lowest);
});

test('Process_HigherRpm_IsLouder', async () => {
  // Arrange
  const motor = await createMotor(createLevels(1, 1, 1, 1));
  render(motor);
  const slow = power(render(motor).exhaust);

  // Act
  const fast = power(render(motor, { rpm: 6791 }).exhaust);

  // Assert
  assert.ok(fast > slow * 1.2 && fast < slow * 2.5);
});

test('Process_AboveRedline_IsNotLouderThanAtRedline', async () => {
  // Arrange
  const [first, second] = [await createMotor(createLevels(1, 1, 1, 1)), await createMotor(createLevels(1, 1, 1, 1))];
  const redline = loudest(render(first, { rpm: 6803, blocks: 200 }).exhaust);

  // Act
  const beyond = loudest(render(second, { rpm: 9001, blocks: 200 }).exhaust);

  // Assert
  assert.ok(beyond < redline * 1.15);
});

test('Process_ConstantRecording_HasNoGapsBetweenPieces', async () => {
  // Arrange
  const motor = await createMotor(createLevels(1, 1, 1, 1));
  render(motor, { blocks: 40 });

  // Act
  const { exhaust } = render(motor, { blocks: 200 });

  // Assert
  assert.ok(Math.min(...exhaust) > loudest(exhaust) * 0.25);
});

for (const rpm of [1213, 2411, 3607])
  test(`Process_At${rpm}Rpm_BeatsOncePerTwoTurns`, async () => {
    // Arrange
    const beat = createBuffer((bank: number, time: number) => {
      const at = time - bank * 5 - 0.5;
      return Math.sin(2 * Math.PI * (at < 3.1 ? at / 0.1 : (at - 3.2) * 30));
    });
    const motor = await createMotor(beat);
    render(motor, { rpm, blocks: 20 });
    const seconds = 4;

    // Act
    const { exhaust } = render(motor, { rpm, blocks: (RATE * seconds) / 128 });

    // Assert
    const beats = exhaust.filter((sample, i) => i && exhaust[i - 1] < 0 && sample >= 0).length;
    assert.ok(abs(beats / seconds - rpm / 120) <= 0.5, String(beats / seconds));
  });

test('Process_RealCyclesAndNoise_SoundsAsBefore', async () => {
  // Arrange
  const noise = createRandom(9);
  const response = await fetch('sounds/car-engine.json');
  const samples = Float32Array.from({ length: RATE * 47 }, () => noise() * 2 - 1);
  const motor = await createMotor({ getChannelData: () => samples } as unknown as AudioBuffer, await response.json());

  // Act
  const parts = [[907, 0], [2609, 1], [5209, 0.4], [6803, 1], [1511, 0]].map(([rpm, load]) => render(motor, { rpm, load, blocks: 50 }));

  // Assert
  const thin = (sound: number[]) => sound.filter((_, i: number) => i % 37 === 0);
  matchesGolden('car/engine-sound', parts.map(({ exhaust, intake }) => [thin(exhaust), thin(intake)]));
});
