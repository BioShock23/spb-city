import assert from 'node:assert/strict';
import { test } from 'node:test';

import { openPack } from '../../src/engine/shared/city/decode/packed-streams.ts';

const packOf = (body: number[], streams: Record<string, number[]>) => {
  const header = Buffer.from(JSON.stringify({ s: streams }));
  const length = Buffer.alloc(4);
  length.writeUInt32LE(header.length);
  return new Uint8Array(Buffer.concat([length, header, Buffer.from(body)]));
};

test('ReadUnsigned_NumbersOfEveryLength_AreRestored', () => {
  // Arrange
  const body = [5, 0x80, 0x01, 0xff, 0xff, 0x7f, 0x80, 0x80, 0x80, 0x80, 0x10];
  const stream = openPack(packOf(body, { a: [0, body.length, 4] })).openStream('a');

  // Act
  const numbers = Array.from({ length: stream.valueCount }, stream.readUnsigned);

  // Assert
  assert.deepEqual(numbers, [5, 128, 2097151, 2 ** 32]);
});

test('ReadSigned_OddNumbers_AreNegative', () => {
  // Arrange
  const stream = openPack(packOf([1, 2, 3, 4], { a: [0, 4, 4] })).openStream('a');

  // Act
  const numbers = Array.from({ length: stream.valueCount }, stream.readSigned);

  // Assert
  assert.deepEqual(numbers, [-1, 1, -2, 2]);
});
