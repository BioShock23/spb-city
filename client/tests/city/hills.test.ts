import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

globalThis.__SPB_PLACE__ = 'izhevsk';
const { decodeCity } = await import('../../src/engine/shared/city/decode.ts');
const { heightOfLevel, hillAt, levelFor, readHills, waterHillAt } = await import('../../src/engine/shared/city/hills.ts');

const read = (name: string) => readFileSync(new URL(`../../data/${name}`, import.meta.url));
const izhevsk = new Uint8Array(Buffer.concat([read('izhevsk.bin'), read('izhevsk-hills.bin')]));

const POND = [44500, 300] as const;
const SQUARE = [46213, -56] as const;

test('ReadHills_CityWithRelief_SquareStandsHighAbovePond', () => {
  // Arrange
  readHills(izhevsk);

  // Act
  const drop = hillAt(...SQUARE) - waterHillAt(...POND);

  // Assert
  assert.ok(drop > 20 && drop < 100, `перепад ${drop}`);
});

test('ReadHills_CityWithoutRelief_IsFlat', () => {
  // Arrange
  const flat = new Uint8Array(read('izhevsk.bin'));

  // Act
  readHills(flat);

  // Assert
  assert.deepEqual([hillAt(...SQUARE), levelFor(100)], [0, 0]);
});

test('DecodeCity_Water_LiesFlatAndBelowItsBanks', () => {
  // Arrange
  const city = decodeCity(izhevsk, true);
  const pond = [...city.waterByTile.values()].flat().filter(({ outline }) => outline.length > 100);

  // Act
  const banks = pond.flatMap(({ outline }) => Array.from({ length: outline.length / 2 }, (_, i) => [outline[i * 2]!, outline[i * 2 + 1]!] as const));
  const sunk = banks.filter(([x, y]) => hillAt(x, y) < waterHillAt(x, y) - 1.5);

  // Assert
  assert.ok(sunk.length < banks.length * 0.02, `${sunk.length} из ${banks.length} точек берега под водой`);
});

test('LevelFor_AnyHeight_ReturnsWithinHalfStep', () => {
  // Arrange
  readHills(izhevsk);
  const ground = hillAt(...SQUARE);

  // Act
  const level = levelFor(ground);

  // Assert
  assert.ok(level > 0 && level < 256);
  assert.ok(Math.abs(heightOfLevel(level) - ground) < 0.4);
});
