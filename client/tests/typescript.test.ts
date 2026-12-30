import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { test } from 'node:test';

const client = new URL('../', import.meta.url);
const files = ['src', 'page', 'scripts', 'tests'].flatMap((folder) =>
  readdirSync(new URL(`${folder}/`, client), { recursive: true }).map((file) => `${folder}/${file}`));

test('Client_AnyFile_IsNotJavaScript', () => {
  // Act
  const scripts = files.filter((file) => /\.[cm]?jsx?$/.test(file));

  // Assert
  assert.deepEqual(scripts, []);
});

test('Client_AnyModule_IsTypeChecked', () => {
  // Arrange
  const modules = files.filter((file) => file.endsWith('.ts'));

  // Act
  const unchecked = modules.filter((file) => /^\s*\/\/ @ts-(nocheck|ignore|expect-error)/m.test(readFileSync(new URL(file, client), 'utf8')));

  // Assert
  assert.ok(modules.length > 1000);
  assert.deepEqual(unchecked, []);
});
