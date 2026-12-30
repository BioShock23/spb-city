import { addAccessories } from './accessories.ts';
import { addFoldedCollars, addRoundNeck, addSimpleCollar, addStandCollar } from './body/collars.ts';
import { addHairAndHat } from './body/hair-and-hat.ts';
import { addHand } from './body/hand.ts';
import { addHeadAndNeck } from './body/head-and-neck.ts';
import { addHood, addHoodiePocket } from './body/hood.ts';
import { addLapels, addPocketFlaps, addSash } from './body/jacket-details.ts';
import { addLegs } from './body/legs.ts';
import { createOutfit } from './body/outfit.ts';
import { addShoe } from './body/shoe.ts';
import { addBelt, addSkirt, addWaistband } from './body/skirt-and-belt.ts';
import { addSleeves } from './body/sleeves.ts';
import { createTorsoSurface } from './body/torso-surface.ts';
import { addTorso } from './body/torso.ts';
import { addVest } from './body/vest.ts';
import { SkinMeshBuilder } from './mesh-builder.ts';
import type { BodyOptions, Outfit } from './body/outfit.ts';
import type { Flag } from '../../shared/math/scalar.ts';
import type { TorsoSurface } from './body/torso-surface.ts';

export { clothThickness } from './body/cloth.ts';
export { handOptionIds } from './body/hand.ts';
export { getTorsoBones, getTorsoEllipse } from './body/torso-shape.ts';

/** ворот, лацканы, карманы, капюшон: всё, что лежит поверх ткани вблизи */
function addClothingDetails(builder: SkinMeshBuilder, outfit: Outfit, surface: TorsoSurface) {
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
export function buildPersonMesh(person: BodyOptions = {}, isDetailed: Flag = 1) {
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
