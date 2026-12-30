import { isSleepingDistrict } from '../tiles/district-helpers.ts';
import { workerCityState } from '../tiles/worker-city.ts';
import { TileMeshBuilder, roadSegmentsAt } from '../tiles/tile-geometry.ts';
import { scratchContext, shrinkCanvas } from '../tiles/ground-mask.ts';
import { placeAddressPlates } from './shop-signs/address-plates.ts';
import { placePanelHouseShops } from './shop-signs/panel-house-shops.ts';
import { placeShopSigns } from './shop-signs/place-signs.ts';
import { ATLAS_SIZE, packSignAtlas } from './shop-signs/sign-atlas.ts';
import { collectSignWalls, createBlockedProbe } from './shop-signs/walls.ts';
import type { SignAtlas } from './shop-signs/sign-atlas.ts';
import type { SignWall, WallBlockTest } from './shop-signs/walls.ts';

/** всё для вывесок одной плитки */
export interface TileSigns {
  tile: number;
  originX: number;
  originY: number;
  segments: number[];
  walls: SignWall[];
  isBlocked: WallBlockTest;
  lights: number[];
  replaced: Set<number>;
  context: OffscreenCanvasRenderingContext2D;
  mesh: TileMeshBuilder;
  atlas: SignAtlas;
}

/** вывески заведений и таблички с адресами на домах */
export function buildShopSigns(tile: number, originX: number, originY: number, transfers: ArrayBuffer[]) {
  const places = workerCityState.lampsByTile.get(tile) || [];
  const segments = roadSegmentsAt(tile);
  if (workerCityState.workerCity.buildings.firstInTile[tile] < 0) {
    return {};
  }
  const signs: TileSigns = {
    tile,
    originX,
    originY,
    segments,
    walls: collectSignWalls(tile),
    isBlocked: createBlockedProbe(tile),
    lights: [] as number[],
    /** начала записей света у домов со своими вывесками: этот свет не нужен */
    replaced: new Set<number>(),
    context: scratchContext(ATLAS_SIZE),
    mesh: new TileMeshBuilder(),
    atlas: { x: 0, row: 0 },
  };
  const { lights, replaced, context, mesh } = signs;
  context.textBaseline = 'middle';
  placeShopSigns(signs, places);
  if (isSleepingDistrict(originX + 250, originY + 250)) {
    placePanelHouseShops(signs);
  }
  placeAddressPlates(signs);
  if (!mesh.vertexCount) {
    shrinkCanvas(context);
    return {
      facadeLights: new Float32Array(replaced.size ? lights.filter((_, k) => !replaced.has(k - (k % 7))) : lights),
    };
  }
  const { packed, usedHeight } = packSignAtlas(signs);
  shrinkCanvas(context);
  transfers.push(packed.buffer);
  return {
    facadeLights: new Float32Array(replaced.size ? lights.filter((_, k) => !replaced.has(k - (k % 7))) : lights),
    sign: mesh.out(transfers),
    simg: packed,
    signImageHeight: usedHeight,
  };
}
