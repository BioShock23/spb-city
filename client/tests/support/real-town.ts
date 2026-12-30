import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

import { bundleForNode } from '../../scripts/node-engine.ts';

const root = new URL('../../', import.meta.url);

const ENTRY = `
export { forgetBrowser } from './scripts/battlefields/browser.ts';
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

/** Настоящие модули движка в Node. */
const loadEngine = async () => {
  const code = await bundleForNode(root, { stdin: { contents: ENTRY, resolveDir: fileURLToPath(root) } });
  const folder = mkdtempSync(join(tmpdir(), 'spb-town-'));
  const file = join(folder, 'engine.mjs');
  writeFileSync(file, code);
  try {
    return await import(pathToFileURL(file) as unknown as string);
  } finally {
    rmSync(folder, { recursive: true });
  }
};

/** Настоящий город без рисования: дома, вода, мосты и улицы. Памятников и стоящих машин нет: их строит воркер. */
export const openTown = async () => {
  const engine = await loadEngine();
  engine.forgetBrowser();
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
