import assert from 'node:assert/strict';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';

const folder = new URL('../golden/', import.meta.url);

const rounded = (value: unknown): unknown => {
  if (typeof value === 'number') return Number.isFinite(value) ? Number(value.toFixed(6)) + 0 : String(value);
  if (ArrayBuffer.isView(value)) return Array.from(value as unknown as ArrayLike<number>, rounded);
  if (value instanceof Map || value instanceof Set) return rounded([...value]);
  if (Array.isArray(value)) return value.map(rounded);
  if (value && typeof value === 'object') return Object.fromEntries(Object.entries(value).filter(([, item]) => item !== undefined && typeof item !== 'function').map(([key, item]) => [key, rounded(item)]));
  return value ?? null;
};

/** Сверяет значение с записанным поведением. Намеренно изменённое поведение перезаписывает npm run test:record. */
export const matchesGolden = (name: string, value: unknown) => {
  const file = new URL(`${name}.json`, folder);
  const actual = JSON.parse(JSON.stringify(rounded(value)));
  if (process.env.GOLDEN === 'write') {
    mkdirSync(new URL('./', file), { recursive: true });
    writeFileSync(file, `${JSON.stringify(actual)}\n`);
    return;
  }
  if (!existsSync(file)) throw new Error(`Нет эталона ${name}: npm run test:record`);
  assert.deepEqual(actual, JSON.parse(readFileSync(file, 'utf8')));
};
