// @ts-nocheck
import { addRearArch, addTriumphalArch } from './general-staff/arch.ts';
import { addFacades } from './general-staff/facades.ts';
import { addChariotHorses, addChariotRiders } from './general-staff/victory-chariot.ts';

/** Главный штаб с аркой и колесницей */
export function addGeneralStaff(mesh) {
  addFacades(mesh);
  addTriumphalArch(mesh);
  addChariotHorses(mesh);
  addRearArch(mesh);
  addChariotRiders(mesh);
  mesh.at(81, -109, 36.2);
}
