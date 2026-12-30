import { addRearArch, addTriumphalArch } from './general-staff/arch.ts';
import { addFacades } from './general-staff/facades.ts';
import { addChariotHorses, addChariotRiders } from './general-staff/victory-chariot.ts';
import type { MeshBuilder } from '../../../../shared/geometry/mesh-builder.ts';

/** Главный штаб с аркой и колесницей */
export function addGeneralStaff(mesh: MeshBuilder) {
  addFacades(mesh);
  addTriumphalArch(mesh);
  addChariotHorses(mesh);
  addRearArch(mesh);
  addChariotRiders(mesh);
  mesh.at(81, -109, 36.2);
}
