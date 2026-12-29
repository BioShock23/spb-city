import { addDivoOstrov } from './petrogradsky-islands/divo-ostrov.js';
import { addKamennyIslandChurch } from './petrogradsky-islands/kamenny-island-church.js';
import { addKamennyIslandPalace, addKamennyIslandTheatre } from './petrogradsky-islands/kamenny-island.js';
import { addMastTowers } from './petrogradsky-islands/mast-towers.js';
import { addChernayaRechkaPavilion, addGorkovskayaPavilion } from './petrogradsky-islands/metro-pavilions.js';
import { addGreenCornerDome, addOchreFacade, addOwlHouse } from './petrogradsky-islands/petrograd-houses.js';
import { addSytnyMarket } from './petrogradsky-islands/sytny-market.js';

/** памятники Петроградской стороны, Крестовского и Каменного островов */
export function addIslandLandmarks(mesh) {
  addDivoOstrov(mesh);
  addGorkovskayaPavilion(mesh);
  addKamennyIslandTheatre(mesh);
  addKamennyIslandPalace(mesh);
  addSytnyMarket(mesh);
  addKamennyIslandChurch(mesh);
  addMastTowers(mesh);
  addOwlHouse(mesh);
  addGreenCornerDome(mesh);
  addOchreFacade(mesh);
  addChernayaRechkaPavilion(mesh);
}
