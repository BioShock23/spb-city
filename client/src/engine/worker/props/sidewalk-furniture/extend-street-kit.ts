import { createBikeRack } from './extend-street-kit/bikes.ts';
import { createCafe } from './extend-street-kit/cafe.ts';
import { createStreetClock } from './extend-street-kit/clock.ts';
import { createFlowerCarpet } from './extend-street-kit/flower-carpet.ts';
import { createFlowerBed, createFlowerBowl, createFlowerRing, createPlanter, createVase } from './extend-street-kit/flower-planters.ts';
import { createKiosk } from './extend-street-kit/kiosk.ts';
import { createBar, createFoliage, createRing } from './extend-street-kit/primitives.ts';
import { createRoadworks } from './extend-street-kit/roadworks.ts';
import { createChainPosts, createMailbox, createSandwichBoard } from './extend-street-kit/sidewalk-posts.ts';
import { createSteam, createVentPavilion } from './extend-street-kit/underground-steam.ts';
import type { AddBox } from '../../geometry/facades.ts';
import type { StreetKit, StreetPrimitives } from '../street-clutter.ts';
import type { SubTileMeshBuilder, TileMeshBuilder } from '../../tiles/tile-geometry.ts';

/** места набора, которые плитка рисует отдельно: стулья кафе и вазоны */
export interface KitSpots {
  /** стулья, по четыре числа: точка и поворот */
  seats?: number[];
  /** вазоны, по пять чисел: точка, размер, случайное число */
  vases?: number[];
}

/** чем рисуют предметы расширенного набора */
export interface StreetDrawing {
  builder: SubTileMeshBuilder;
  steamBuilder: TileMeshBuilder;
  kit: StreetKit & KitSpots;
  addBox: AddBox;
  addCylinder: StreetPrimitives['addCylinder'];
  addPanel: StreetPrimitives['pan'];
  addDisc: StreetPrimitives['disc'];
  addFineDetail: (drawDetail: () => void) => void;
  addBar: ReturnType<typeof createBar>;
  addRing: ReturnType<typeof createRing>;
  addFoliage: ReturnType<typeof createFoliage>;
}

export type ExtendedStreetKit = ReturnType<typeof extendStreetKit>;

/** добавляет в набор кафе, клумбы, киоски, часы, ремонт */
export const extendStreetKit = (builder: SubTileMeshBuilder, addBox: AddBox, snowBuilder: TileMeshBuilder, steamBuilder: TileMeshBuilder, kit: StreetKit) => {
  const { addCylinder, pan: addPanel, disc: addDisc } = kit.primitives;
  const addFineDetail = (drawDetail: () => void) => (builder.fn ? builder.fn(drawDetail) : drawDetail());
  const addBar = createBar(builder);
  const addRing = createRing(builder);
  const addFoliage = createFoliage(builder);
  Object.assign(kit.primitives, {
    bar: addBar,
    ring: addRing,
    blob: addFoliage,
  });
  const drawing: StreetDrawing = { builder, steamBuilder, kit, addBox, addCylinder, addPanel, addDisc, addFineDetail, addBar, addRing, addFoliage };
  return Object.assign(kit as StreetKit & KitSpots & { primitives: { bar: typeof addBar; ring: typeof addRing; blob: typeof addFoliage } }, {
    cafe: createCafe(drawing),
    bikes: createBikeRack(drawing),
    chain: createChainPosts(drawing),
    vase: createVase(drawing),
    bed: createFlowerBed(drawing),
    bowl: createFlowerBowl(drawing),
    ball: createFlowerRing(drawing),
    carpet: createFlowerCarpet(drawing),
    planter: createPlanter(drawing),
    kiosk: createKiosk(drawing),
    clock: createStreetClock(drawing),
    vent: createVentPavilion(drawing),
    roadworks: createRoadworks(drawing),
    aframe: createSandwichBoard(drawing),
    post: createMailbox(drawing),
    steam: createSteam(drawing),
  });
};
