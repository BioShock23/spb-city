import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { test } from 'node:test';

import { glslModule } from '../../scripts/glsl.ts';
import { fillSlots, withDefines } from '../../src/engine/shared/glsl.ts';

const src = new URL('../../src/', import.meta.url);
const files = readdirSync(src, { recursive: true }).map(String);
const read = (file: string) => readFileSync(new URL(file, src), 'utf8');

test('Module_FileWithInclude_ImportsPartInItsPlace', () => {
  // Act
  const code = glslModule('float a;\n#include "./part.glsl"\nfloat b;\n');

  // Assert
  assert.equal(code, 'import part0 from "./part.glsl";\nexport default "float a;\\n" + part0 + "float b;\\n";\n');
});

test('FillSlots_SlotInShader_IsReplacedByChunk', () => {
  // Act
  const text = fillSlots('float a;\n#include <waves>\nfloat b;\n', { waves: 'float $&;' });

  // Assert
  assert.equal(text, 'float a;\nfloat $&;\nfloat b;\n');
});

test('FillSlots_NoSuchSlot_Throws', () => {
  // Act
  const fill = () => fillSlots('float a;\n', { waves: '' });

  // Assert
  assert.throws(fill);
});

test('WithDefines_TwoValues_PutsThemBeforeShader', () => {
  // Act
  const text = withDefines('void main(){}\n', { HEIGHT: 2.5, COUNT: 3 });

  // Assert
  assert.equal(text, '#define HEIGHT 2.5\n#define COUNT 3\nvoid main(){}\n');
});

test('Source_AnyModule_HasNoShaderText', () => {
  // Arrange
  const modules = files.filter((file) => file.endsWith('.ts'));

  // Act
  const withShader = modules.filter((file) => /void main|gl_Position|gl_FragC/.test(read(file)));

  // Assert
  assert.deepEqual(withShader, []);
});

test('Shaders_AnyFile_IsUsed', () => {
  // Arrange
  const texts = files.filter((file) => /\.(ts|glsl)$/.test(file)).map((file) => [file, read(file)]);
  const used = new Set(
    texts.flatMap(([file, text]) =>
      [...text.matchAll(/(?:from ['"]|#include ")([^'"]+\.glsl)['"]/g)].map(([, path]) => new URL(path, new URL(file, src)).href)),
  );

  // Act
  const forgotten = files.filter((file) => file.endsWith('.glsl') && !used.has(new URL(file, src).href));

  // Assert
  assert.deepEqual(forgotten, []);
});

test('Shaders_WithVersion_HaveItOnFirstLine', () => {
  // Arrange
  const shaders = files.filter((file) => file.endsWith('.glsl'));

  // Act
  const broken = shaders.filter((file) => read(file).indexOf('#version') > 0);

  // Assert
  assert.deepEqual(broken, []);
});
