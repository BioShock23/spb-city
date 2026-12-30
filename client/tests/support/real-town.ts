import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

import { build } from 'esbuild';

import { glslFiles } from '../../scripts/glsl.ts';

const root = new URL('../../', import.meta.url);

const ENTRY = `
export { decodeCity } from './src/engine/shared/city/decode.ts';
export { tileStreamingState } from './src/engine/page/tiles/tile-streaming.ts';
export { indexRoads } from './src/engine/page/boot/startup/index-roads.ts';
export { hudState } from './src/engine/page/ui/hud.ts';
export { player, findClearSpot } from './src/engine/page/player/placement.ts';
export { collisionState, isInsideBuilding, isInsideLandmark, pushOutOfWalls, wallSegmentsByTile, wallSegmentsOf, yardSegmentsByTile } from './src/engine/page/player/collision.ts';
export { createWalk } from './src/engine/page/player/on-foot/walk.ts';
export { groundHeightAt, isWaterAt, streetNameAt } from './src/engine/page/city/ground-height.ts';
export { tileIndexAt } from './src/engine/shared/city/grid.ts';
`;

const HOOKS = 'export const hooks = { battle: true, crash: { block: () => null }, player: { carry: () => null, boost: () => 1, pace: 1, lowered: 0, jump: () => true, land() {}, cadence: () => 0 }, car: {}, police: {} };';

const BROWSER = ['document', 'location', 'window', 'localStorage', 'matchMedia', 'devicePixelRatio', 'innerWidth', 'innerHeight', 'addEventListener', 'screen', 'requestAnimationFrame'];

/** Отвечает на любое обращение самим собой: модулям движка при загрузке нужен браузер, а нам от них только расчёты. */
const createDummy = () => {
  const dummy: unknown = new Proxy(function () {} as unknown as new () => object, {
    get: (_, name) => (name === Symbol.toPrimitive ? () => 0 : name === Symbol.iterator ? [][Symbol.iterator] : dummy),
    set: () => true,
    apply: () => dummy,
    construct: () => dummy as object,
  });
  return dummy;
};

const withBrowser = async <Result>(work: () => Promise<Result>) => {
  const missing = BROWSER.filter((name) => !(name in globalThis));
  for (const name of missing) Object.defineProperty(globalThis, name, { value: createDummy(), configurable: true });
  try {
    return await work();
  } finally {
    for (const name of missing) delete (globalThis as Record<string, unknown>)[name];
  }
};

/** Настоящие модули движка в Node: вместо нашей половины игры пустые hooks. */
const loadEngine = async () => {
  const { outputFiles } = await build({
    stdin: { contents: ENTRY, resolveDir: fileURLToPath(root) },
    bundle: true, format: 'esm', platform: 'node', target: 'es2022', write: false, logLevel: 'error',
    define: { 'globalThis.__SPB_CITY__': 'true', __SPB_MODELS__: '{}' },
    plugins: [glslFiles, {
      name: 'no-game',
      setup(context) {
        context.onLoad({ filter: /[\\/]src[\\/]game\.ts$/ }, () => ({ contents: HOOKS }));
      },
    }],
  });
  const folder = mkdtempSync(join(tmpdir(), 'spb-town-'));
  const file = join(folder, 'engine.mjs');
  writeFileSync(file, outputFiles[0].contents);
  try {
    return await import(pathToFileURL(file) as unknown as string);
  } finally {
    rmSync(folder, { recursive: true });
  }
};

/** Настоящий город без рисования: дома, вода, мосты и улицы. Памятников и стоящих машин нет: их строит воркер. */
export const openTown = async () => {
  const engine = await withBrowser(loadEngine);
  const read = (path: string) => readFileSync(new URL(path, root));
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
    shut: () => false,
    streetAt: engine.streetNameAt,
    freeAt: engine.findClearSpot,
    /** Ставит на плитку одну ограду: два конца и верх. */
    fence(ends: number[], top: number) {
      const tile = engine.tileIndexAt((ends[0] + ends[2]) / 2, (ends[1] + ends[3]) / 2);
      engine.yardSegmentsByTile.set(tile, Float32Array.from([...ends, top]));
      engine.wallSegmentsByTile.delete(tile);
    },
    pushOutOfWalls: engine.pushOutOfWalls,
    createWalk: engine.createWalk,
    collideWithParkedCars: (fromX: number, fromY: number, x: number, y: number) => [x, y],
  };
};
