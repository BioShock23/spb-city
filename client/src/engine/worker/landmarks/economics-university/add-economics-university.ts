import { useCampusFrame } from './add-economics-university/campus.ts';
import { addCanalFence } from './add-economics-university/canal-fence.ts';
import { addCanalFront } from './add-economics-university/canal-front.ts';
import { addCourtGalleries } from './add-economics-university/court-galleries.ts';
import { addCourtyard } from './add-economics-university/courtyard.ts';
import { addHorseshoeBuilding } from './add-economics-university/horseshoe-building.ts';
import { addMainBuilding } from './add-economics-university/main-building.ts';
import { addStreetFence } from './add-economics-university/street-fence.ts';
import { addStreetPavilions } from './add-economics-university/street-pavilions.ts';
import type { MeshBuilder } from '../../../shared/geometry/mesh-builder.ts';

/** комплекс экономического университета: корпуса, двор, бюст Кваренги, ограда */
export function addEconomicsUniversity(mesh: MeshBuilder) {
  addHorseshoeBuilding(mesh);
  addCanalFront(mesh);
  addCourtGalleries(mesh);
  addMainBuilding(mesh);
  addStreetPavilions(mesh);
  useCampusFrame(mesh);
  addStreetFence(mesh);
  addCourtyard(mesh);
  addCanalFence(mesh);
}
