import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { test } from 'node:test';

const root = new URL('../../', import.meta.url);
// Весь репозиторий, а не список папок: новая папка тоже под запретом.
const files = execFileSync('git', ['ls-files', '-z', '--cached', '--others', '--exclude-standard'], { cwd: root, encoding: 'utf8' })
  .split('\0')
  .filter((file) => file && existsSync(new URL(file, root)));

test('Repository_AnyFile_IsNotJavaScript', () => {
  // Act
  const scripts = files.filter((file) => /\.[cm]?jsx?$/i.test(file));

  // Assert
  assert.deepEqual(scripts, [], `JavaScript в репозитории запрещён, перепишите на TypeScript: ${scripts.join(', ')}`);
});

test('Repository_AnyDeclaration_IsOnlyGlobals', () => {
  // Act
  const declarations = files.filter((file) => /\.d\.[cm]?ts$/.test(file));

  // Assert
  assert.deepEqual(declarations, ['client/src/globals.d.ts'], 'Типы пишутся в самом модуле, а не в .d.ts рядом с ним');
});

test('Repository_AnyModule_IsTypeChecked', () => {
  // Arrange
  const modules = files.filter((file) => /\.[cm]?tsx?$/.test(file));

  // Act
  const outside = modules.filter((file) => !file.startsWith('client/'));
  const unchecked = modules.filter((file) => /^\s*\/\/ @ts-(nocheck|ignore|expect-error)/m.test(readFileSync(new URL(file, root), 'utf8')));

  // Assert
  assert.ok(modules.length > 1000);
  assert.deepEqual(outside, [], 'tsc проверяет только client/');
  assert.deepEqual(unchecked, []);
});
