// @ts-nocheck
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

/** добавляет в набор кафе, клумбы, киоски, часы, ремонт */
export const extendStreetKit = (builder: SubTileMeshBuilder, addBox, snowBuilder, steamBuilder, kit) => {
  const { addCylinder, pan: addPanel, disc: addDisc } = kit.primitives;
  const addFineDetail = (drawDetail) => (builder.fn ? builder.fn(drawDetail) : drawDetail());
  const addBar = createBar(builder);
  const addRing = createRing(builder);
  const addFoliage = createFoliage(builder);
  Object.assign(kit.primitives, {
    bar: addBar,
    ring: addRing,
    blob: addFoliage,
  });
  const drawing = { builder, steamBuilder, kit, addBox, addCylinder, addPanel, addDisc, addFineDetail, addBar, addRing, addFoliage };
  return Object.assign(kit, {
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
