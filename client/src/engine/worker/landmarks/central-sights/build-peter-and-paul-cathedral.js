import { addAltarDome } from './build-peter-and-paul-cathedral/altar-dome.js';
import { addSpire, addTowerBody, addTowerTiers } from './build-peter-and-paul-cathedral/bell-tower.js';
import { baseYaw, towerX } from './build-peter-and-paul-cathedral/kit.js';
import { addNaveBody, addNaveWindows } from './build-peter-and-paul-cathedral/nave.js';
import { addWestFront } from './build-peter-and-paul-cathedral/west-front.js';

/** Петропавловский собор: неф, колокольня со шпилем и ангелом */
export function buildPeterAndPaulCathedral(builder) {
  builder.at(37.1, 1240.9, baseYaw);
  addNaveBody(builder);
  const towerOrigin = builder.w(towerX, 0);
  const naveOrigin = builder.w(2, 0);
  addNaveWindows(builder, naveOrigin);
  addTowerBody(builder);
  builder.at(towerOrigin[0], -towerOrigin[1], baseYaw - 90);
  addWestFront(builder);
  addTowerTiers(builder, towerOrigin);
  addSpire(builder);
  addAltarDome(builder);
  builder.solid(2, 0, 62, 30).solid(towerX, 0, 17, 27);
  return builder;
}
