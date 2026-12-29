// @ts-nocheck
import { CITY_MIN_X, CITY_MIN_Y, TILE_ROWS, TILE_SIZE } from '../../../shared/city/grid.ts';
import { SEA_MAP_HEIGHT, SEA_MAP_WIDTH, sea } from '../waves.ts';

/** направление течения в точке, null там, где вода стоит */
export const flowAt = (x: number, y: number) => {
  const flowMap = sea.flowMap;
  if (!flowMap) {
    return null;
  }
  const cellX = Math.floor((x - CITY_MIN_X) / 50);
  const cellY = Math.floor((CITY_MIN_Y + TILE_ROWS * TILE_SIZE - y) / 50);
  if (cellX < 0 || cellY < 0 || cellX >= SEA_MAP_WIDTH || cellY >= SEA_MAP_HEIGHT) {
    return null;
  }
  const offset = (cellY * SEA_MAP_WIDTH + cellX) * 4;
  const flowX = flowMap[offset + 1] / 127.5 - 1;
  const flowY = flowMap[offset + 2] / 127.5 - 1;
  return flowX * flowX + flowY * flowY < 0.05 ? null : [flowX, flowY];
};
