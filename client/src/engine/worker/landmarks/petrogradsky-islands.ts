import { addDivoOstrov } from './petrogradsky-islands/divo-ostrov.ts';
import { addKamennyIslandChurch } from './petrogradsky-islands/kamenny-island-church.ts';
import { addKamennyIslandPalace, addKamennyIslandTheatre } from './petrogradsky-islands/kamenny-island.ts';
import { addMastTowers } from './petrogradsky-islands/mast-towers.ts';
import { addChernayaRechkaPavilion, addGorkovskayaPavilion } from './petrogradsky-islands/metro-pavilions.ts';
import { addGreenCornerDome, addOchreFacade, addOwlHouse } from './petrogradsky-islands/petrograd-houses.ts';
import { addSytnyMarket } from './petrogradsky-islands/sytny-market.ts';
import type { MeshBuilder } from '../../shared/geometry/mesh-builder.ts';

/** памятники Петроградской стороны, Крестовского и Каменного островов */
export function addIslandLandmarks(mesh: MeshBuilder) {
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
