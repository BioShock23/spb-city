import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

import { build } from 'esbuild';

const root = new URL('../../', import.meta.url);

const ENTRY = `
export { decodeCity } from './src/engine/shared/city/decode.js';
export { tileStreamingState } from './src/engine/page/tiles/tile-streaming.js';
export { indexRoads } from './src/engine/page/boot/startup/index-roads.js';
export { hudState } from './src/engine/page/ui/hud.js';
export { player, findClearSpot } from './src/engine/page/player/placement.js';
export { collisionState, isInsideBuilding, isInsideLandmark, wallSegmentsOf } from './src/engine/page/player/collision.js';
export { groundHeightAt, isWaterAt, streetNameAt } from './src/engine/page/city/ground-height.js';
export { tileIndexAt } from './src/engine/shared/city/grid.js';
`;

const HOOKS = 'export const hooks = { battle: true, crash: { block: () => null }, player: {}, car: {}, police: {} };';

const BROWSER = ['document', 'location', 'window', 'localStorage', 'matchMedia', 'devicePixelRatio', 'innerWidth', 'innerHeight', 'addEventListener', 'screen', 'requestAnimationFrame'];

/** Отвечает на любое обращение самим собой: модулям движка при загрузке нужен браузер, а нам от них только расчёты. */
const createDummy = () => {
  const dummy = new Proxy(function () {}, {
    get: (_, name) => (name === Symbol.toPrimitive ? () => 0 : name === Symbol.iterator ? [][Symbol.iterator] : dummy),
    set: () => true,
    apply: () => dummy,
    construct: () => dummy,
  });
  return dummy;
};

const withBrowser = async (work) => {
  const missing = BROWSER.filter((name) => !(name in globalThis));
  for (const name of missing) Object.defineProperty(globalThis, name, { value: createDummy(), configurable: true });
  try {
    return await work();
  } finally {
    for (const name of missing) delete globalThis[name];
  }
};

/** Настоящие модули движка в Node: вместо нашей половины игры пустые hooks. */
const loadEngine = async () => {
  const { outputFiles } = await build({
    stdin: { contents: ENTRY, resolveDir: fileURLToPath(root) },
    bundle: true, format: 'esm', platform: 'node', target: 'es2022', write: false, logLevel: 'error',
    define: { 'globalThis.__SPB_CITY__': 'true', __SPB_MODELS__: '{}' },
    plugins: [{
      name: 'no-game',
      setup(context) {
        context.onLoad({ filter: /[\\/]src[\\/]game\.js$/ }, () => ({ contents: HOOKS }));
      },
    }],
  });
  const folder = mkdtempSync(join(tmpdir(), 'spb-town-'));
  const file = join(folder, 'engine.mjs');
  writeFileSync(file, outputFiles[0].contents);
  try {
    return await import(pathToFileURL(file));
  } finally {
    rmSync(folder, { recursive: true });
  }
};

/** Настоящий город без рисования: дома, вода, мосты и улицы. Памятников и стоящих машин нет: их строит воркер. */
export const openTown = async () => {
  const engine = await withBrowser(loadEngine);
  const read = (path) => readFileSync(new URL(path, root));
  const { tileStreamingState, collisionState, hudState } = engine;
  tileStreamingState.city = engine.decodeCity(new Uint8Array(Buffer.concat([read('data/city.bin'), read('data/roads/routes.json')])), false);
  collisionState.landmarkOutlines = [];
  hudState.placeScenes = { entries: [] };
  await engine.indexRoads(async () => {});
  return {
    city: tileStreamingState.city,
    player: engine.player,
    isInsideBuilding: engine.isInsideBuilding,
    inSol: engine.isInsideLandmark,
    segs: engine.wallSegmentsOf,
    tileOf: engine.tileIndexAt,
    water: engine.isWaterAt,
    ground: engine.groundHeightAt,
    streetAt: engine.streetNameAt,
    freeAt: engine.findClearSpot,
    collideWithParkedCars: (fromX, fromY, x, y) => [x, y],
  };
};
