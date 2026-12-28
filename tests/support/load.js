import { readFileSync } from 'node:fs';
import { runInThisContext } from 'node:vm';

const root = new URL('../../', import.meta.url);

export const CODE = process.env.CODE ?? 'modules';

/** Выполняет старый файл из src как обычный скрипт страницы: он кладёт своё в window.__*. */
export const runLegacy = (...names) => {
  for (const name of names) runInThisContext(readFileSync(new URL(`src/${name}.js`, root), 'utf8'), { filename: `src/${name}.js` });
};

/** Один и тот же набор тестов проверяет старый код (CODE=legacy) и новый (CODE=modules). */
export const choose = ({ legacy, modules }) => (CODE === 'legacy' ? legacy() : modules());

export const load = (path) => import(new URL(path, root));
