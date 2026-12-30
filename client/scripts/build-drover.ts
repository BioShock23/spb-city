import { copyFileSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';

import { bundleForNode } from './node-engine.ts';

/** Погонщик ботов для сервера: программа, карта города и преграды. */
const root = new URL('../', import.meta.url);
const read = (path: string) => readFileSync(new URL(path, root));
const dist = new URL('dist-drover/', root);

rmSync(dist, { recursive: true, force: true });
mkdirSync(dist);
const code = await bundleForNode(root, { entryPoints: ['src/drover/main.ts'] });
writeFileSync(new URL('drover.mjs', dist), code);
writeFileSync(new URL('city.bin', dist), Buffer.concat([read('data/city.bin'), read('data/roads/routes.json')]));
copyFileSync(new URL('data/obstacles.json', root), new URL('obstacles.json', dist));
console.log(`dist-drover/drover.mjs: ${(code.length / 1e6).toFixed(2)} МБ`);
