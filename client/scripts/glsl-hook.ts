import { readFileSync } from 'node:fs';
import { registerHooks } from 'node:module';

import { glslModule } from './glsl.ts';

/** Шейдеры для тестов: Node сам не умеет импортировать .glsl. */
registerHooks({
  load: (url, context, next) =>
    url.endsWith('.glsl') ? { format: 'module', shortCircuit: true, source: glslModule(readFileSync(new URL(url), 'utf8')) } : next(url, context),
});
