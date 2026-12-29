import { bodyMaterial } from '../mesh-builder.js';

/** толщина ткани поверх тела */
export const clothThickness = {
  tee: 0.006,
  shirt: 0.007,
  knit: 0.014,
  zip: 0.017,
  suit: 0.016,
  coat: 0.024,
  puff: 0.034,
  plaid: 0.011,
  skin: 0,
};

export const clothMaterial = {
  tee: bodyMaterial.tee,
  shirt: bodyMaterial.silk,
  knit: bodyMaterial.knit,
  zip: bodyMaterial.zip,
  suit: bodyMaterial.suit,
  coat: bodyMaterial.coat,
  puff: bodyMaterial.puff,
  plaid: bodyMaterial.plaid,
  skin: bodyMaterial.skin,
};

/** насколько ткань свисает с груди и насколько мнётся */
export const clothDrape = {
  tee: [0.75, 1],
  shirt: [0.2, 0.7],
  knit: [0.6, 0.8],
  zip: [0.7, 1],
  suit: [0.3, 0.35],
  coat: [0.45, 0.45],
  puff: [0.8, 0.25],
  plaid: [0.75, 1],
  skin: [0, 0],
};
