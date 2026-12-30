import { place } from './place.ts';
import type { Vec2 } from '../math/vec3.ts';

export const TILE_SIZE = 500;

export const TILE_COLUMNS = 65;

export const TILE_ROWS = 67;

export const CITY_MIN_X = place.origin[0] - 15000;

export const CITY_MIN_Y = place.origin[1] - 17000;

export const tileIndexAt = (x: number, y: number) => {
  const column = Math.floor((x - CITY_MIN_X) / TILE_SIZE);
  const row = Math.floor((y - CITY_MIN_Y) / TILE_SIZE);
  return column < 0 || row < 0 || column >= TILE_COLUMNS || row >= TILE_ROWS ? -1 : column + TILE_COLUMNS * row;
};

const METERS_PER_LON_DEGREE = 111320 * Math.cos((place.lat * Math.PI) / 180);

const METERS_PER_LAT_DEGREE = 111320 * 1.0009;

export const projectLonLat = (lon: number, lat: number): Vec2 => [place.origin[0] + (lon - place.lon) * METERS_PER_LON_DEGREE, place.origin[1] + (lat - place.lat) * METERS_PER_LAT_DEGREE];

export const hash01 = (x: number, y = 0) => {
  let hashed = (Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263)) | 0;
  hashed = Math.imul(hashed ^ (hashed >>> 13), 1274126177);
  return ((hashed ^ (hashed >>> 16)) >>> 0) / 4294967296;
};
