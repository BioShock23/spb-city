import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

import { buildCityFile } from './city-file.ts';
import { readOsm } from './osm.ts';

/** Собирает data/izhevsk.bin из ответов Overpass: node scripts/city/izhevsk.ts <папка с json>. */
globalThis.__SPB_PLACE__ = 'izhevsk';
const { CITY_MIN_X, CITY_MIN_Y, projectLonLat, TILE_COLUMNS, TILE_ROWS, TILE_SIZE } = await import('../../src/engine/shared/city/grid.ts');

const folder = process.argv[2];
if (!folder) throw new Error('Нужна папка с картой');
const elements = readdirSync(folder).filter((name) => name.endsWith('.json')).flatMap((name) => JSON.parse(readFileSync(`${folder}/${name}`, 'utf8')).elements);
const { REPLACED_HOUSES, squareTrees } = await import('../../src/engine/shared/city/izhevsk-square.ts');
const map = readOsm(elements, projectLonLat);
/** Торговые и зрелищные дома у площади, на карте просто «дом». */
const PUBLIC_HOUSES = new Set([36538833, 152841855, 152841857, 152841883, 93183496, 28988890]);
map.shapes = map.shapes
  .filter(({ id }) => !REPLACED_HOUSES.has(id))
  .map((shape) => (PUBLIC_HOUSES.has(shape.id) ? { ...shape, tags: { ...shape.tags, building: 'retail' } } : shape));
map.nodes.push(...squareTrees.map((at, i) => ({ id: -1 - i, tags: { natural: 'tree' }, at })));
const { header, file } = buildCityFile(map, { minX: CITY_MIN_X, minY: CITY_MIN_Y, size: TILE_SIZE, columns: TILE_COLUMNS, rows: TILE_ROWS });
const target = new URL('../../data/izhevsk.bin', import.meta.url);
writeFileSync(target, file);
console.log(fileURLToPath(target), `${(file.length / 1e6).toFixed(2)} МБ`, JSON.stringify({ ...header, pal: header.pal.length }));
