import { MeshBuilder } from '../../../shared/geometry/mesh-builder.js';
import { addDumaTower } from './add-duma-tower.js';
import { addRedCathedral } from './add-red-cathedral.js';
import { addTolstoySquareHouse } from './add-tolstoy-square-house.js';
import { addBuddhistDatsan } from './add-buddhist-datsan.js';
import { addChesmeChurch } from './add-chesme-church.js';
import { addMosqueMinarets } from './add-mosque-minarets.js';
import { addNewHollandArch } from './add-new-holland-arch.js';
import { addElaginPalace } from '../elagin-palace.js';
import { addNakhimovSchool } from '../nakhimov-school.js';
import { addIoannovskyConvent } from '../ioannovsky-convent.js';
import { addKonstantinovskyPalace } from '../konstantinovsky-palace.js';
import { addPetrogradMonument } from '../petrograd-monument.js';
import { addLakhtaPodiums } from '../lakhta-center.js';
import { addIslandLandmarks } from '../petrogradsky-islands.js';
import { addTallMasts } from '../tall-masts.js';
import { addBeloselskyPalace, addHermitageAtlantes } from './build-historic-landmarks/atlantes.js';
import { addChoralSynagogue } from './build-historic-landmarks/choral-synagogue.js';
import { addFinlandStation } from './build-historic-landmarks/finland-station.js';
import { addMosquePortal } from './build-historic-landmarks/mosque-portal.js';
import { addArmenianChurch, addCatherineChurch } from './build-historic-landmarks/nevsky-churches.js';
import { addOrthodoxChurches } from './build-historic-landmarks/orthodox-churches.js';
import { addAcademyOfSciencesPortico, addMarblePalaceFacades, addTauridePalace } from './build-historic-landmarks/palaces.js';
import { addPrinceVladimirCathedral } from './build-historic-landmarks/prince-vladimir-cathedral.js';
import { addSteepleChurches } from './build-historic-landmarks/steeple-churches.js';
import { addSummerPalace } from './build-historic-landmarks/summer-palace.js';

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
