import { CATHEDRAL, GOVERNMENT, KIOSKS, MONUMENT, PALACE, THEATRE, TV_TOWER, levelOfSite } from '../../shared/city/izhevsk-square.ts';
import { MeshBuilder } from '../../shared/geometry/mesh-builder.ts';
import { addCathedral } from './izhevsk/cathedral.ts';
import { addGovernment } from './izhevsk/government.ts';
import { addPalace } from './izhevsk/palace.ts';
import { addBenches, addKiosk, addMonument, addPergola } from './izhevsk/square.ts';
import { addTheatre } from './izhevsk/theatre.ts';
import { addTvTower } from './izhevsk/tv-tower.ts';

/** Памятники Ижевска. Дома и киоски стоят каждый на своей ступени холма, остальное идёт по земле. */
export const buildIzhevskLandmarks = (levels: number[]) => {
  const mesh = new MeshBuilder();
  for (const [site, add] of [[GOVERNMENT, addGovernment], [THEATRE, addTheatre], [PALACE, addPalace], [MONUMENT, addMonument], [CATHEDRAL, addCathedral], [TV_TOWER, addTvTower]] as const) {
    mesh.level = levelOfSite(levels, site);
    add(mesh);
  }
  for (const kiosk of KIOSKS) {
    mesh.level = levelOfSite(levels, kiosk);
    addKiosk(mesh, kiosk);
  }
  mesh.level = 0;
  addPergola(mesh);
  addBenches(mesh);
  return mesh;
};
