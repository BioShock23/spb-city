import { useCampusFrame } from './add-economics-university/campus.js';
import { addCanalFence } from './add-economics-university/canal-fence.js';
import { addCanalFront } from './add-economics-university/canal-front.js';
import { addCourtGalleries } from './add-economics-university/court-galleries.js';
import { addCourtyard } from './add-economics-university/courtyard.js';
import { addHorseshoeBuilding } from './add-economics-university/horseshoe-building.js';
import { addMainBuilding } from './add-economics-university/main-building.js';
import { addStreetFence } from './add-economics-university/street-fence.js';
import { addStreetPavilions } from './add-economics-university/street-pavilions.js';

/** комплекс экономического университета: корпуса, двор, бюст Кваренги, ограда */
export function addEconomicsUniversity(mesh) {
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
