import { readFileSync } from 'node:fs';

import type { Plugin } from 'esbuild';

const INCLUDE = /^#include "(.+)"\n/gm;

/** Модуль, который отдаёт текст шейдера. Общий кусок импортируется, поэтому в сборке он один на всех. */
export const glslModule = (source: string) => {
  const files = [...source.matchAll(INCLUDE)].map(([, file]) => file);
  const imports = files.map((file, index) => `import part${index} from ${JSON.stringify(file)};\n`);
  const [first, ...rest] = source.replace(INCLUDE, '\0').split('\0');
  return `${imports.join('')}export default ${JSON.stringify(first)}${rest.map((text, index) => ` + part${index} + ${JSON.stringify(text)}`).join('')};\n`;
};

/** Шейдеры для сборки. */
export const glslFiles: Plugin = {
  name: 'glsl',
  setup(context) {
    context.onLoad({ filter: /\.glsl$/ }, ({ path }) => ({ contents: glslModule(readFileSync(path, 'utf8')), loader: 'js' }));
  },
};
