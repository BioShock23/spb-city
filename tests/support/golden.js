import assert from 'node:assert/strict';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';

import { CODE } from './load.js';

const folder = new URL('../golden/', import.meta.url);

const rounded = (value) => {
  if (typeof value === 'number') return Number.isFinite(value) ? Number(value.toFixed(6)) + 0 : String(value);
  if (ArrayBuffer.isView(value)) return Array.from(value, rounded);
  if (value instanceof Map || value instanceof Set) return rounded([...value]);
  if (Array.isArray(value)) return value.map(rounded);
  if (value && typeof value === 'object') return Object.fromEntries(Object.entries(value).filter(([, item]) => item !== undefined && typeof item !== 'function').map(([key, item]) => [key, rounded(item)]));
  return value ?? null;
};

/** Сверяет значение с записью поведения старого кода. Запись делается только со старого кода: CODE=legacy GOLDEN=write. */
export const matchesGolden = (name, value) => {
  const file = new URL(`${name}.json`, folder);
  const actual = JSON.parse(JSON.stringify(rounded(value)));
  if (process.env.GOLDEN === 'write') {
    if (CODE !== 'legacy') throw new Error('Эталон записывается только со старого кода');
    mkdirSync(new URL('./', file), { recursive: true });
    writeFileSync(file, `${JSON.stringify(actual)}\n`);
    return;
  }
  if (!existsSync(file)) throw new Error(`Нет эталона ${name}: CODE=legacy GOLDEN=write npm test`);
  assert.deepEqual(actual, JSON.parse(readFileSync(file, 'utf8')));
};
