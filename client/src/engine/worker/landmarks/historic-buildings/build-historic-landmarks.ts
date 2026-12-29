// @ts-nocheck
import { MeshBuilder } from '../../../shared/geometry/mesh-builder.ts';
import { addDumaTower } from './add-duma-tower.ts';
import { addRedCathedral } from './add-red-cathedral.ts';
import { addTolstoySquareHouse } from './add-tolstoy-square-house.ts';
import { addBuddhistDatsan } from './add-buddhist-datsan.ts';
import { addChesmeChurch } from './add-chesme-church.ts';
import { addMosqueMinarets } from './add-mosque-minarets.ts';
import { addNewHollandArch } from './add-new-holland-arch.ts';
import { addElaginPalace } from '../elagin-palace.ts';
import { addNakhimovSchool } from '../nakhimov-school.ts';
import { addIoannovskyConvent } from '../ioannovsky-convent.ts';
import { addKonstantinovskyPalace } from '../konstantinovsky-palace.ts';
import { addPetrogradMonument } from '../petrograd-monument.ts';
import { addLakhtaPodiums } from '../lakhta-center.ts';
import { addIslandLandmarks } from '../petrogradsky-islands.ts';
import { addTallMasts } from '../tall-masts.ts';
import { addBeloselskyPalace, addHermitageAtlantes } from './build-historic-landmarks/atlantes.ts';
import { addChoralSynagogue } from './build-historic-landmarks/choral-synagogue.ts';
import { addFinlandStation } from './build-historic-landmarks/finland-station.ts';
import { addMosquePortal } from './build-historic-landmarks/mosque-portal.ts';
import { addArmenianChurch, addCatherineChurch } from './build-historic-landmarks/nevsky-churches.ts';
import { addOrthodoxChurches } from './build-historic-landmarks/orthodox-churches.ts';
import { addAcademyOfSciencesPortico, addMarblePalaceFacades, addTauridePalace } from './build-historic-landmarks/palaces.ts';
import { addPrinceVladimirCathedral } from './build-historic-landmarks/prince-vladimir-cathedral.ts';
import { addSteepleChurches } from './build-historic-landmarks/steeple-churches.ts';
import { addSummerPalace } from './build-historic-landmarks/summer-palace.ts';

/** приглушает цвет штукатурки, жёлтую сильнее */
const darkenPlaster = (mesh) => {
  for (let vertex = 0; vertex < mesh.vertexCount; vertex++) {
    if (mesh.positions[vertex * 4 + 3] == 15) {
      const shade = mesh.colors[vertex * 4] > mesh.colors[vertex * 4 + 2] * 1.75 ? 0.78 : 0.88;
      for (let channel = 0; channel < 3; channel++) {
        mesh.colors[vertex * 4 + channel] *= shade;
      }
    }
  }
};

/** строит меш всех храмов, дворцов и памятников */
export function buildHistoricLandmarks() {
  const mesh = new MeshBuilder();
  addOrthodoxChurches(mesh);
  addSteepleChurches(mesh);
  addCatherineChurch(mesh);
  addArmenianChurch(mesh);
  addChoralSynagogue(mesh);
  addDumaTower(mesh);
  addRedCathedral(mesh);
  addTolstoySquareHouse(mesh);
  addSummerPalace(mesh);
  addMosquePortal(mesh);
  addBuddhistDatsan(mesh);
  addChesmeChurch(mesh);
  addMosqueMinarets(mesh);
  addNewHollandArch(mesh);
  addHermitageAtlantes(mesh);
  addBeloselskyPalace(mesh);
  addPrinceVladimirCathedral(mesh);
  addElaginPalace(mesh);
  addNakhimovSchool(mesh);
  addIoannovskyConvent(mesh);
  addKonstantinovskyPalace(mesh);
  addPetrogradMonument(mesh);
  addLakhtaPodiums(mesh);
  addIslandLandmarks(mesh);
  addTallMasts(mesh);
  addMarblePalaceFacades(mesh);
  addTauridePalace(mesh);
  addAcademyOfSciencesPortico(mesh);
  addFinlandStation(mesh);
  darkenPlaster(mesh);
  return mesh;
}
