import { fileURLToPath } from 'node:url';

import { build } from 'esbuild';

import { packGuns } from './gun-models.mjs';

const gunModels = (folder) => ({
  name: 'gun-models',
  setup(context) {
    context.onResolve({ filter: /^gun-models$/ }, ({ path }) => ({ path, namespace: 'gun-models' }));
    context.onLoad({ filter: /.*/, namespace: 'gun-models' }, () => ({ contents: packGuns(folder), loader: 'json' }));
  },
});

/** Собирает src/index.js и всё, что он подключает, в один скрипт для страницы. */
export const bundleGame = async (root) => {
  const { outputFiles } = await build({
    absWorkingDir: fileURLToPath(root),
    entryPoints: ['src/index.js'],
    bundle: true,
    format: 'iife',
    target: 'es2022',
    minify: true,
    write: false,
    plugins: [gunModels(new URL('models/', root))],
  });
  return outputFiles[0].text;
};
