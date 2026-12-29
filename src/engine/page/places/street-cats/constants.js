import { MAX_CATS } from '../../../shared/places/street-cats.js';

export const CAT_DEGREE = Math.PI / 180;

export const CAT_BONE_COUNT = 14;

export const MAX_SPARROWS = 10;

export const FIRST_SPARROW_BONE = (MAX_CATS + 1) * CAT_BONE_COUNT;

export const CAT_BONE_ROWS = FIRST_SPARROW_BONE + MAX_SPARROWS * 4;

/** город поделён на клетки, в каждой не больше одного кота */
export const CAT_CELL_SIZE = 30;

export const CAT_RADIUS = 85;
