import { packGuns } from './gun-models.mjs';
import { createHash } from 'node:crypto';
import { copyFileSync, cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { deflateRawSync } from 'node:zlib';

import { mainPatches } from './patches.mjs';

const root = new URL('../', import.meta.url);
const read = (path) => readFileSync(new URL(path, root));

const replaceOnce = (text, from, to) => {
  const parts = text.split(from);
  if (parts.length !== 2) throw new Error(`Ожидалось одно вхождение, найдено ${parts.length - 1}: ${from.slice(0, 80)}`);
  return parts.join(to);
};

const cutBetween = (text, start, end) => {
  const from = text.indexOf(start);
  const to = text.indexOf(end, from);
  if (from < 0 || to < 0) throw new Error(`Не найден участок: ${start.slice(0, 80)}`);
  return text.slice(0, from) + text.slice(to);
};

const applyPatch = (text, { from, until, to }) => {
  if (!until) return replaceOnce(text, from, to);
  const parts = [from, until].map((mark) => text.split(mark).length - 1);
  if (parts.some((count) => count !== 1)) throw new Error(`Участок определяется неоднозначно (${parts}): ${from.slice(0, 80)}`);
  return text.slice(0, text.indexOf(from)) + to + text.slice(text.indexOf(until));
};

const pack = (main, worker, city) => {
  const [a, b, c] = [main, worker, city].map((part) => deflateRawSync(part, { level: 9 }));
  const header = Buffer.alloc(12);
  header.writeUInt32LE(a.length, 0);
  header.writeUInt32LE(b.length, 4);
  header.writeUInt32LE(c.length, 8);
  return Buffer.concat([header, a, b, c]);
};

const main = mainPatches.reduce(applyPatch, read('src/main.js').toString('utf8'));
const bundle = pack(Buffer.from(main), read('src/worker.js'), read('data/city.bin'));
const hash = createHash('sha256').update(bundle).digest('hex');
const bundleName = `spb-${hash.slice(0, 10)}.bin`;

const icon = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect width="32" height="32" rx="7" fill="#1d3b5c"/><path d="M16 4l2 12h6v10H8V16h6z" fill="#ffce54"/></svg>';
const credit = '<a id="based" href="https://ptikh.net/spb" target="_blank" rel="noopener">На основе ptikh.net/spb</a><style>#note{display:none!important}#based{display:none}body:not(.play) #based{display:block;position:fixed;right:16px;top:16px;z-index:3;font-size:12px;color:#fff;opacity:.6;text-decoration:none}</style>';

const storage = 'https://867a08d5-b73c-4857-9b55-139611306c23.selstorage.ru/';
let html = read('original/index.html').toString('utf8');
html = cutBetween(html, "(()=>{const U=navigator.userAgent,ph=", '(async()=>{const $=i=>');
html = replaceOnce(html, 'N=7821202', `N=${bundle.length}`);
html = replaceOnce(html, "(own=k>1&&k%2==0)?'https://ptikh.net/spb/spb-aa5f3b6251.bin':'" + storage + "spb-aa5f3b6251.bin'", `'${bundleName}'`);
html = replaceOnce(html, 'aa5f3b6251dbf3ce1a1a54e56db3bf4b3b0a4b5e5a028360dba4ef8724556605', hash);
html = html.replaceAll(storage, '');

html = cutBetween(html, '<link rel="canonical"', '<meta name="description"');
html = cutBetween(html, '<link rel="icon"', '<meta name="twitter:card"');
html = replaceOnce(html, '<meta name="twitter:card"', `<link rel="icon" href="data:image/svg+xml,${encodeURIComponent(icon)}"><meta name="twitter:card"`);
html = cutBetween(html, '<a id="lg"', '</div>\n<div id="start">');
html = replaceOnce(html, '<div id="me">', '<div id="me" style="display:none!important">');
html = cutBetween(html, '<button id="aro"', '</div>\n<section id="arts"');
html = cutBetween(html, '<section id="arts"', '<div id="map">');
html = replaceOnce(html, 'Весь город в одном файле. ptikh.net/spb', 'Весь город в браузере');
html = cutBetween(html, 'Весь город в браузере в масштабе', '</p><div id="gos">');
html = replaceOnce(html, '</h1><p>', '</h1><p>Весь город 1:1 прямо в браузере');
html = replaceOnce(html, 'initial-scale=1,viewport-fit=cover', 'initial-scale=1,maximum-scale=1,viewport-fit=cover');
html = replaceOnce(html, 'Выйти на Дворцовую', 'Играть');
html = replaceOnce(html, 'Вернуться на Дворцовую', 'Вернуться в город');
const [walkButton, carButton] = ['walk', 'car'].map((mode) => html.match(new RegExp(`<button[^>]*data-m="?${mode}\\b[^>]*>.*?</button>`, 's'))[0]);
html = replaceOnce(html, carButton, '');
html = replaceOnce(html, walkButton, walkButton + carButton);
html = replaceOnce(html, 'Смотреть кино', 'Кино');
html = replaceOnce(html, 'Начать экскурсию', 'Экскурсия');
html = replaceOnce(html, '© участники OpenStreetMap</a>', '© участники OpenStreetMap</a>' + credit);

html = replaceOnce(html, '</body></html>', `<script>${read('src/health.js')}${read('src/drive.js')}${read('src/crash-sound.js')}${read('src/crash.js')}${read('src/car-engine.js')}${read('src/car-sound.js')}${read('src/car.js')}${read('src/pools.js')}${read('src/people.js')}window.__gunModels=${packGuns(new URL('models/', root))};${read('src/weapon-models.js')}${read('src/gun-sound.js')}${read('src/ammo.js')}${read('src/recoil.js')}${read('src/reload.js')}${read('src/smoke.js')}${read('src/shells.js')}${read('src/aim.js')}${read('src/sprint.js')}${read('src/hipfire.js')}${read('src/weapon.js')}${read('src/police-field.js')}${read('src/police-squad.js')}${read('src/police-roads.js')}${read('src/police-driver.js')}${read('src/police-chase.js')}${read('src/police.js')}${read('src/touch.js')}${read('src/ui.js')}</script></body></html>`);

const dist = new URL('dist/', root);
rmSync(dist, { recursive: true, force: true });
mkdirSync(dist);
writeFileSync(new URL('index.html', dist), html);
writeFileSync(new URL(bundleName, dist), bundle);
for (const image of ['hero-22073f62.webp', 'hero-p-43266833.webp'])
  copyFileSync(new URL(`original/${image}`, root), new URL(image, dist));
cpSync(new URL('sounds/', root), new URL('sounds/', dist), { recursive: true });
copyFileSync(new URL('licenses/randomation-vehicle-physics.txt', root), new URL('randomation-vehicle-physics.LICENSE.txt', dist));

console.log(`dist/${bundleName}: ${(bundle.length / 1e6).toFixed(2)} МБ`);
