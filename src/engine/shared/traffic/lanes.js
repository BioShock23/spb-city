import { hash01 } from '../city/grid.js';

export const parkingSide = (road) =>
  road.c < 2 || road.c > 3 || road.z || road.w < (road.ow ? 5.4 : 7) ? 0 : road.w < 10 ? (road.ow || hash01(road.i, 77) < 0.5 ? -1 : 1) : 2;
