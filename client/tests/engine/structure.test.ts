import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { test } from 'node:test';

const engine = new URL('../../src/engine/', import.meta.url);

const importsOf = (part: string) =>
  (readdirSync(new URL(`${part}/`, engine), { recursive: true }) as string[])
    .filter((file) => file.endsWith('.ts') && !file.endsWith('.data.ts'))
    .flatMap((file) => {
      const from = new URL(`${part}/${file}`, engine);
      return [...readFileSync(from, 'utf8').matchAll(/^(?:import|export)[^;]*?from '([^']+)';/gm)].map(([, path]) => ({
        from: `${part}/${file}`,
        to: path.startsWith('.') ? new URL(path, from).href.replace(engine.href, '') : path,
      }));
    });

for (const [part, allowed] of [
  ['shared', /^(shared\/|clipper-lib$)/],
  ['worker', /^(shared\/|worker\/|clipper-lib$)/],
  ['page', /^(shared\/|page\/|three$|.*\/src\/game\.ts$)/],
] as [string, RegExp][])
  test(`Import_From_${part}_StaysInsideAllowedParts`, () => {
    // Arrange
    const imports = importsOf(part);

    // Act
    const foreign = imports.filter(({ to }) => !allowed.test(to));

    // Assert
    assert.ok(imports.length > 20);
    assert.deepEqual(foreign, []);
  });
