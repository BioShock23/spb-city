import { forgetBrowser } from './browser.ts';
import { decodeCity } from '../engine/shared/city/decode.ts';
import { tileIndexAt } from '../engine/shared/city/grid.ts';
import { detailTiles, tileStreamingState } from '../engine/page/tiles/tile-streaming.ts';
import { indexRoads } from '../engine/page/boot/startup/index-roads.ts';
import { bridgeWallSegments } from '../engine/page/landmarks/nevsky-bridge.ts';
import { hudState } from '../engine/page/ui/hud.ts';
import { player, findClearSpot } from '../engine/page/player/placement.ts';
import { collideWithParkedCars, collisionState, isInsideBuilding, isInsideLandmark, wallSegmentsOf, yardSegmentsByTile } from '../engine/page/player/collision.ts';
import { groundHeightAt, isWaterAt, streetNameAt } from '../engine/page/city/ground-height.ts';
import { floodState } from '../engine/page/water/flood.ts';
import { createBallistics } from '../world/ballistics.ts';
import type { Game } from '../engine/page/boot/startup/game-object.ts';
import type { People } from '../people/index.ts';
import type { Obstacles } from './obstacles.ts';

/** С земли: припаркованные машины мешают только тому, кто не выше. */
const ON_FOOT = 1.72;

export type Town = Awaited<ReturnType<typeof openTown>>;

/** Город для ботов без рисования: дома, вода, мосты, улицы и запечённые преграды. raw: карта города вместе с дорогами. */
export const openTown = async (raw: Uint8Array, { outlines, walls, tiles }: Obstacles) => {
  forgetBrowser();
  tileStreamingState.city = decodeCity(raw, false);
  hudState.placeScenes = { entries: [] } as unknown as typeof hudState.placeScenes;
  collisionState.landmarkOutlines = outlines;
  collisionState.landmarkSegments = [...walls, ...bridgeWallSegments()];
  for (const { tile, origin, fences, cars } of tiles) {
    yardSegmentsByTile.set(tile, Float32Array.from(fences));
    detailTiles.set(tile, { origin, park: Float32Array.from(cars) } as unknown as Parameters<typeof detailTiles.set>[1]);
  }
  player.eyeHeight = ON_FOOT;
  await indexRoads(async () => {});
  const game = {
    city: tileStreamingState.city,
    mode: 'plane',
    player,
    cars: [],
    still: [],
    waterLevel: floodState.waterLevel,
    /** Крыши хранит видеокарта, а здесь дом непрозрачен по высоте целиком. */
    roofWalker: { surfaceHeight: () => 0 },
    isInsideBuilding,
    inSol: isInsideLandmark,
    segs: wallSegmentsOf,
    tileOf: tileIndexAt,
    water: isWaterAt,
    ground: groundHeightAt,
    shut: () => false,
    streetAt: streetNameAt,
    freeAt: findClearSpot,
    collideWithParkedCars,
  } as unknown as Game;
  return { game, world: createBallistics(game, { trace: () => null } as unknown as People) };
};
