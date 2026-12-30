import { createHash } from 'node:crypto';
import { copyFileSync, cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { deflateRawSync } from 'node:zlib';

import { transform } from 'esbuild';

import { bundlePage, bundleWorker } from './bundle.ts';
import type { Loader } from 'esbuild';

const root = new URL('../', import.meta.url);
const read = (path: string) => readFileSync(new URL(path, root));

/** Архив: три длины по четыре байта, затем сжатые код страницы, код воркера и данные города. */
const pack = (...files: Uint8Array[]) => {
  const parts = files.map((file) => deflateRawSync(file, { level: 9 }));
  const header = Buffer.alloc(12);
  parts.forEach((part, index) => header.writeUInt32LE(part.length, index * 4));
  return Buffer.concat([header, ...parts]);
};

const fill = (template: string, values: Record<string, string | number>) =>
  template.replace(/\{\{([\w.]+)\}\}/g, (mark, name: string) => {
    if (!(name in values)) throw new Error(`Нечем заполнить ${mark}`);
    return values[name] as string;
  });

const minify = async (path: string, loader: Loader) => (await transform(read(path).toString('utf8'), { loader, minify: true, target: 'es2022' })).code.trim();

const city = !process.argv.includes('--stock');
const [page, worker, styles, loader] = await Promise.all([
  bundlePage(root, city),
  bundleWorker(root, city),
  minify('page/styles.css', 'css'),
  minify('page/loader.ts', 'ts'),
]);
if (worker.length < 1000) throw Error('Empty city worker');
const base = read('data/city.bin');
if (city && createHash('sha256').update(base).digest('hex') !== '16bca3eec90a61d927ba6ff27b4b0d50d160183e5c655c0d85215d9b4364721c')
  throw Error('Revalidate city road and building IDs before enabling extensions');
const bundle = pack(page, worker, city ? Buffer.concat([base, read('data/roads/routes.json')]) : base);
const sha256 = createHash('sha256').update(bundle).digest('hex');
const bundleName = `spb-${sha256.slice(0, 10)}.bin`;
const template = read('page/index.html').toString('utf8');
const build = createHash('sha256').update(JSON.stringify([template, styles, loader, sha256])).digest('hex').slice(0, 10);
const html = fill(template, {
  build,
  styles,
  loader: fill(loader, { 'pack.name': bundleName, 'pack.size': bundle.length, 'pack.sha256': sha256 }),
});

const dist = new URL('dist/', root);
rmSync(dist, { recursive: true, force: true });
mkdirSync(dist);
writeFileSync(new URL('index.html', dist), html);
writeFileSync(new URL('version.json', dist), JSON.stringify({ build }));
writeFileSync(new URL(bundleName, dist), bundle);
for (const file of ['hero-22073f62.webp', 'hero-p-43266833.webp', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'icon-full-512.png'])
  copyFileSync(new URL(`page/${file}`, root), new URL(file, dist));
cpSync(new URL('sounds/', root), new URL('sounds/', dist), { recursive: true });
copyFileSync(new URL('../licenses/randomation-vehicle-physics.txt', root), new URL('randomation-vehicle-physics.LICENSE.txt', dist));

if (city) {
  copyFileSync(new URL('data/facades/credits.json', root), new URL('facades.json', dist));
  for (const name of ['drift-gang', 'vehicles', 'roads'])
    copyFileSync(new URL('../licenses/' + name + '.txt', root), new URL(name + '.LICENSE.txt', dist));
}

console.log(`dist/${bundleName}: ${(bundle.length / 1e6).toFixed(2)} МБ`);
