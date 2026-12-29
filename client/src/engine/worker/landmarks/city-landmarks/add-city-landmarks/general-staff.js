import { addRearArch, addTriumphalArch } from './general-staff/arch.js';
import { addFacades } from './general-staff/facades.js';
import { addChariotHorses, addChariotRiders } from './general-staff/victory-chariot.js';

/** Главный штаб с аркой и колесницей */
export function addGeneralStaff(mesh) {
  addFacades(mesh);
  addTriumphalArch(mesh);
  addChariotHorses(mesh);
  addRearArch(mesh);
  addChariotRiders(mesh);
  mesh.at(81, -109, 36.2);
}
