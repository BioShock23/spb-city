// @ts-nocheck
import { CITY_MIN_X, CITY_MIN_Y, TILE_COLUMNS, TILE_ROWS, TILE_SIZE } from '../../shared/city/grid.ts';

export const CITY_WIDTH = TILE_COLUMNS * TILE_SIZE;

export const CITY_HEIGHT = TILE_ROWS * TILE_SIZE;

export const distanceOutsideCity = (x: number, y: number) =>
  Math.max(CITY_MIN_X - x, x - CITY_MIN_X - CITY_WIDTH, CITY_MIN_Y - y, y - CITY_MIN_Y - CITY_HEIGHT);
