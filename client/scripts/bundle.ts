// @ts-nocheck
import { packVehicles } from './car-models.ts';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

import { build } from 'esbuild';

import { packGuns } from './gun-models.ts';

const gunModels = (folder: URL) => ({
  name: 'gun-models',
  setup(context) {
    context.onResolve({ filter: /^gun-models$/ }, ({ path }) => ({ path, namespace: 'gun-models' }));
    context.onLoad({ filter: /.*/, namespace: 'gun-models' }, () => ({ contents: packGuns(folder), loader: 'json' }));
  },
});

/** Math.hypot в несколько раз медленнее обычного корня, а three зовёт его каждый кадр. */
const fastHypot = {
  name: 'fast-hypot',
  setup(context) {
    context.onLoad({ filter: /node_modules[\\/]three[\\/]build[\\/].*\.js$/ }, ({ path }) => ({
      contents: `${readFileSync(path, 'utf8').replaceAll('Math.hypot(', '__hypot(')}
function __hypot(x, y, z) { return Math.sqrt(z === undefined ? x * x + y * y : x * x + y * y + z * z); }`,
      loader: 'js',
    }));
  },
};

/** Из общих модулей воркеру достаётся только то, что он вызывает. */
const onlyUsed = {
  name: 'only-used',
  setup(context) {
    context.onResolve({ filter: /^\.\.?\// }, ({ importer, path, resolveDir }) =>
      importer.replaceAll('\\', '/').endsWith('/worker/index.ts') ? null : { path: resolve(resolveDir, path), sideEffects: false });
  },
};

const bundle = async (root, entry: string, plugins, city: boolean) => {
  const { outputFiles } = await build({
    absWorkingDir: fileURLToPath(root),
    entryPoints: [entry],
    bundle: true,
    format: 'iife',
    target: 'es2022',
    minify: true,
    legalComments: 'none',
    tsconfigRaw: { compilerOptions: { verbatimModuleSyntax: true } },
    write: false,
    define: {
      'globalThis.__SPB_CITY__': String(city),
      __SPB_MODELS__: city && entry === 'src/index.ts' ? JSON.stringify(packVehicles(root)) : '{}',
    },
    plugins,
  });
  return Buffer.from(outputFiles[0].contents);
};

/** Страница: движок и вся игра одним скриптом. */
export const bundlePage = (root, city = false) => bundle(root, 'src/index.ts', [gunModels(new URL('models/', root)), fastHypot], city);

/** Воркер: строит дома, дороги и памятники. */
export const bundleWorker = (root: URL, city = false) => bundle(root, 'src/engine/worker/index.ts', [onlyUsed], city);
