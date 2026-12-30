import assert from 'node:assert/strict';
import { test } from 'node:test';

import { createVolume } from '../../src/engine/page/audio/volume.ts';

const createStorage = (saved: string | null = null) => {
  const storage = { saved, getItem: () => storage.saved, setItem: (_: string, value: string) => void (storage.saved = value) };
  return storage;
};

for (const [saved, expected] of [[null, 1], ['0.4', 0.4], ['0', 1], ['7', 1], ['мусор', 1]] as const)
  test(`Start_Saved${saved}_PlaysAt${expected}`, () => {
    // Act
    const volume = createVolume(createStorage(saved));

    // Assert
    assert.deepEqual([volume.on, volume.level], [true, expected]);
  });

test('Start_StorageForbidden_PlaysAtFull', () => {
  // Arrange
  const refuse = () => {
    throw new Error('запрещено');
  };
  const volume = createVolume({ getItem: refuse, setItem: refuse });

  // Act
  volume.set(0.5);
  volume.keep();

  // Assert
  assert.equal(volume.level, 0.5);
});

test('Set_OutOfRange_StaysWithinIt', () => {
  // Arrange
  const volume = createVolume(createStorage());

  // Act
  volume.set(1.1);

  // Assert
  assert.deepEqual([volume.level, volume.gain], [1, 1]);
});

test('Toggle_AfterDraggingToZero_ReturnsKeptLevel', () => {
  // Arrange
  const storage = createStorage();
  const volume = createVolume(storage);
  volume.set(0.6);
  volume.keep();
  for (const level of [0.3, 0.05, 0]) volume.set(level);
  volume.keep();
  const silent = [volume.on, volume.gain];

  // Act
  volume.toggle();

  // Assert
  assert.deepEqual(silent, [false, 0]);
  assert.deepEqual([volume.on, volume.level, storage.saved], [true, 0.6, '0.6']);
});

test('Set_WhileMuted_TurnsSoundOn', () => {
  // Arrange
  const volume = createVolume(createStorage());
  volume.toggle();

  // Act
  volume.set(0.2);

  // Assert
  assert.deepEqual([volume.on, volume.level], [true, 0.2]);
});
