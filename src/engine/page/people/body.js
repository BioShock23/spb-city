import { addAccessories } from './accessories.js';
import { addFoldedCollars, addRoundNeck, addSimpleCollar, addStandCollar } from './body/collars.js';
import { addHairAndHat } from './body/hair-and-hat.js';
import { addHand } from './body/hand.js';
import { addHeadAndNeck } from './body/head-and-neck.js';
import { addHood, addHoodiePocket } from './body/hood.js';
import { addLapels, addPocketFlaps, addSash } from './body/jacket-details.js';
import { addLegs } from './body/legs.js';
import { createOutfit } from './body/outfit.js';
import { addShoe } from './body/shoe.js';
import { addBelt, addSkirt, addWaistband } from './body/skirt-and-belt.js';
import { addSleeves } from './body/sleeves.js';
import { createTorsoSurface } from './body/torso-surface.js';
import { addTorso } from './body/torso.js';
import { addVest } from './body/vest.js';
import { SkinMeshBuilder } from './mesh-builder.js';

export { clothThickness } from './body/cloth.js';
export { handOptionIds } from './body/hand.js';
export { getTorsoBones, getTorsoEllipse } from './body/torso-shape.js';

/** ворот, лацканы, карманы, капюшон: всё, что лежит поверх ткани вблизи */
function addClothingDetails(builder, outfit, surface) {
  const { person, wear, coatKind, hasRoundNeck } = outfit;
  if (hasRoundNeck) {
    addRoundNeck(builder, outfit, surface);
  }
  addFoldedCollars(builder, outfit, surface);
  if ((wear == 'suit' || wear == 'coat') && !person.vest) {
    addLapels(builder, outfit, surface);
  }
  if (person.sash) {
    addSash(builder, outfit, surface);
  }
  if ((coatKind && wear != 'puff') || wear == 'suit') {
    addPocketFlaps(builder, outfit, surface);
  }
  if ((wear == 'zip' && !person.hood) || wear == 'puff') {
    addStandCollar(builder, outfit, surface);
  }
  if (person.hood) {
    addHood(builder, outfit, surface);
  }
  if (wear == 'zip' && person.hood && !person.vest) {
    addHoodiePocket(builder, outfit, surface);
  }
}

/** вся сетка человека: голова, одежда, руки, ноги, вещи */
export function buildPersonMesh(person = {}, isDetailed = 1) {
  const builder = new SkinMeshBuilder();
  const isLowDetail = !isDetailed;
  const outfit = createOutfit(person, isLowDetail);
  const surface = createTorsoSurface(outfit);
  const { skirt, isTucked, coatKind } = outfit;
  addHeadAndNeck(builder, outfit);
  addHairAndHat(builder, outfit);
  addTorso(builder, outfit, surface);
  if (isLowDetail) {
    addSimpleCollar(builder, outfit, surface);
  } else {
    addClothingDetails(builder, outfit, surface);
  }
  if (skirt && coatKind != 2) {
    addSkirt(builder, outfit, surface);
  }
  if (isTucked && skirt && !isLowDetail) {
    addWaistband(builder, outfit, surface);
  }
  if (person.belt && !skirt) {
    addBelt(builder, outfit, surface);
  }
  if (person.vest) {
    addVest(builder, outfit, surface);
  }
  for (const side of [1, -1]) {
    addSleeves(builder, outfit, side);
    addHand(builder, side, person, isLowDetail);
  }
  for (const side of [1, -1]) {
    addLegs(builder, outfit, surface, side);
    addShoe(builder, side, person, isLowDetail);
  }
  addAccessories(builder, person, isLowDetail);
  return builder;
}
