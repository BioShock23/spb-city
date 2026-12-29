// @ts-nocheck
import { addBackpack, addDeliveryBox } from './accessories/backpack.ts';
import { addBag } from './accessories/bag.ts';
import { addCamera } from './accessories/camera.ts';
import { addDog } from './accessories/dog.ts';
import { addFishingRod, addPhone, addStick, addUmbrella } from './accessories/hand-held.ts';
import { addGlasses, addHeadphones, addScarf } from './accessories/head-and-neck.ts';
import { addCart, addPram } from './accessories/wheeled.ts';

export const accessoryOptionIds = {
  glasses: 1,
  scarf: 2,
  phones: 3,
  umbrella: 4,
  phone: 5,
  pack: 6,
  bag: 7,
  camera: 8,
  box: 9,
  cart: 10,
  pram: 11,
  dog: 12,
  hat: 13,
  longh: 14,
  coat: 15,
  stick: 16,
  rod: 17,
};

/** строит вещь, если она есть у человека, и помечает её вершины номером: по нему толпа прячет лишнее */
const addAccessory = (builder, person, isLowDetail, key: string, build) => {
  if (person[key]) {
    builder.optionId = (person.opts && accessoryOptionIds[key]) || 0;
    build(builder, person, isLowDetail, person[key]);
    builder.optionId = 0;
  }
};

/** очки, шарф, сумки, зонт, тележка, коляска, собака, удочка */
export function addAccessories(builder: SkinMeshBuilder, person, isLowDetail) {
  addAccessory(builder, person, isLowDetail, 'glasses', addGlasses);
  addAccessory(builder, person, isLowDetail, 'scarf', addScarf);
  addAccessory(builder, person, isLowDetail, 'phones', addHeadphones);
  addAccessory(builder, person, isLowDetail, 'pack', addBackpack);
  addAccessory(builder, person, isLowDetail, 'box', addDeliveryBox);
  addAccessory(builder, person, isLowDetail, 'bag', addBag);
  addAccessory(builder, person, isLowDetail, 'camera', addCamera);
  addAccessory(builder, person, isLowDetail, 'phone', addPhone);
  addAccessory(builder, person, isLowDetail, 'umbrella', addUmbrella);
  addAccessory(builder, person, isLowDetail, 'stick', addStick);
  addAccessory(builder, person, isLowDetail, 'cart', addCart);
  addAccessory(builder, person, isLowDetail, 'pram', addPram);
  addAccessory(builder, person, isLowDetail, 'dog', addDog);
  addAccessory(builder, person, isLowDetail, 'rod', addFishingRod);
}
