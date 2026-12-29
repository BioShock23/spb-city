// @ts-nocheck
import { TREE_CLEARINGS } from '../../exclusions.ts';
import { TILE_SIZE } from '../../../../shared/city/grid.ts';

/** проверка по карте земли: в точке газон и рядом нет запретного круга */
export function createPlantableTest(originX: number, originY: number, groundMask: number[]) {
  const clearings = TREE_CLEARINGS.filter(
    (circle) =>
      circle[0] > originX - 99 && circle[0] < originX + TILE_SIZE + 99 && circle[1] > originY - 99 && circle[1] < originY + TILE_SIZE + 99,
  );
  return (x: number, y: number) => {
    for (let i = 0; i < clearings.length; i++) {
      const circle = clearings[i];
      const dx = x + originX - circle[0];
      const dy = y + originY - circle[1];
      if (dx * dx + dy * dy < circle[2] * circle[2]) {
        return false;
      }
    }
    const pixel =
      (Math.min(255, Math.max(0, Math.floor(((TILE_SIZE - y) * 256) / TILE_SIZE))) * 256 +
        Math.min(255, Math.max(0, Math.floor((x * 256) / TILE_SIZE)))) *
      4;
    return groundMask[pixel] > 200 && groundMask[pixel + 1] < 40 && groundMask[pixel + 2] < 40;
  };
}
