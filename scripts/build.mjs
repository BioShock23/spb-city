import { createHash } from 'node:crypto';
import { copyFileSync, cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { deflateRawSync } from 'node:zlib';

import { transform } from 'esbuild';

import { bundlePage, bundleWorker } from './bundle.mjs';

const root = new URL('../', import.meta.url);
const read = (path) => readFileSync(new URL(path, root));

/** Архив: три длины по четыре байта, затем сжатые код страницы, код воркера и данные города. */
const pack = (...files) => {
  const parts = files.map((file) => deflateRawSync(file, { level: 9 }));
  const header = Buffer.alloc(12);
  parts.forEach((part, index) => header.writeUInt32LE(part.length, index * 4));
  return Buffer.concat([header, ...parts]);
};

const fill = (template, values) =>
  template.replace(/\{\{([\w.]+)\}\}/g, (mark, name) => {
    if (!(name in values)) throw new Error(`Нечем заполнить ${mark}`);
    return values[name];
  });

const minify = async (path, loader) => (await transform(read(path).toString('utf8'), { loader, minify: true, target: 'es2022' })).code.trim();

const [page, worker, styles, loader] = await Promise.all([
  bundlePage(root),
  bundleWorker(root),
  minify('page/styles.css', 'css'),
  minify('page/loader.js', 'js'),
]);
const bundle = pack(page, worker, read('data/city.bin'));
const sha256 = createHash('sha256').update(bundle).digest('hex');
const bundleName = `spb-${sha256.slice(0, 10)}.bin`;
const html = fill(read('page/index.html').toString('utf8'), {
  styles,
  loader: fill(loader, { 'pack.name': bundleName, 'pack.size': bundle.length, 'pack.sha256': sha256 }),
});

const dist = new URL('dist/', root);
rmSync(dist, { recursive: true, force: true });
mkdirSync(dist);
writeFileSync(new URL('index.html', dist), html);
writeFileSync(new URL(bundleName, dist), bundle);
for (const image of ['hero-22073f62.webp', 'hero-p-43266833.webp']) copyFileSync(new URL(`page/${image}`, root), new URL(image, dist));
cpSync(new URL('sounds/', root), new URL('sounds/', dist), { recursive: true });
copyFileSync(new URL('licenses/randomation-vehicle-physics.txt', root), new URL('randomation-vehicle-physics.LICENSE.txt', dist));

console.log(`dist/${bundleName}: ${(bundle.length / 1e6).toFixed(2)} МБ`);
