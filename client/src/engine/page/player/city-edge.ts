import { CITY_MIN_X, CITY_MIN_Y, TILE_COLUMNS, TILE_ROWS, tileIndexAt } from '../../shared/city/grid.ts';
import { CITY_HEIGHT, CITY_WIDTH, distanceOutsideCity } from '../city/bounds.ts';
import type { Buildings } from '../../shared/city/decode/buildings.ts';
import type { Flag } from '../../shared/math/scalar.ts';
import type { isWaterAt } from '../city/ground-height.ts';
import type { showToast as showHudToast } from '../ui/hud.ts';
import type { Player } from './placement.ts';

interface EdgeParts {
  buildings: Buildings;
  player: Player;
  water: typeof isWaterAt;
  button: HTMLElement;
  toast: typeof showHudToast;
}

export type CityEdge = ReturnType<typeof createCityEdge>;

/** у края города: замедление, кнопка и подсказка */
export function createCityEdge({ buildings, player, water: isWater, button, toast: showToast }: EdgeParts) {
  let outsideTiles: Uint8Array | null = null;
  let checkDelay = 0;
  let isOutside = false;
  let lastToastAt = -1000000000;
  const floodOutsideTiles = () => {
    outsideTiles = new Uint8Array(TILE_COLUMNS * TILE_ROWS);
    const isEmptyTile = (tileId: number) => !buildings.countInTile[tileId];
    const queue: number[] = [];
    for (let tileId = 0; tileId < TILE_COLUMNS * TILE_ROWS; tileId++) {
      const column = tileId % TILE_COLUMNS;
      const row = (tileId / TILE_COLUMNS) | 0;
      if ((!column || !row || column == TILE_COLUMNS - 1 || row == TILE_ROWS - 1) && isEmptyTile(tileId)) {
        outsideTiles[tileId] = 1;
        queue.push(tileId);
      }
    }
    for (; queue.length;) {
      const tileId = queue.pop()!;
      const column = tileId % TILE_COLUMNS;
      for (const [step, isAllowed] of [
        [1, column < TILE_COLUMNS - 1],
        [-1, column > 0],
        [TILE_COLUMNS, 1],
        [-TILE_COLUMNS, 1],
      ] as [number, Flag][]) {
        const neighbor = tileId + step;
        if (isAllowed && neighbor >= 0 && neighbor < TILE_COLUMNS * TILE_ROWS && !outsideTiles[neighbor] && isEmptyTile(neighbor)) {
          outsideTiles[neighbor] = 1;
          queue.push(neighbor);
        }
      }
    }
  };
  const isSurroundedByOutside = (x: number, y: number) => {
    for (let rowStep = -1; rowStep < 2; rowStep++) {
      for (let columnStep = -1; columnStep < 2; columnStep++) {
        const tileId = tileIndexAt(x + columnStep * 400, y + rowStep * 400);
        if (tileId >= 0 && !outsideTiles![tileId]) {
          return false;
        }
      }
    }
    return true;
  };
  return {
    get on() {
      return isOutside;
    },
    slow(moveX: number, moveY: number) {
      const distance = distanceOutsideCity(player.x, player.y);
      return distance < 600
        ? 1
        : (Math.max(CITY_MIN_X - player.x, player.x - CITY_MIN_X - CITY_WIDTH) >
            Math.max(CITY_MIN_Y - player.y, player.y - CITY_MIN_Y - CITY_HEIGHT)
              ? (player.x < CITY_MIN_X ? -1 : 1) * moveX
              : (player.y < CITY_MIN_Y ? -1 : 1) * moveY) > 0
          ? Math.max(0, 1 - (distance - 600) / 2400) ** 2
          : 1;
    },
    step(dt: number, isEnabled: boolean) {
      if ((checkDelay -= dt) > 0) {
        return;
      }
      checkDelay = 0.4;
      if (!outsideTiles) {
        floodOutsideTiles();
      }
      const distance = distanceOutsideCity(player.x, player.y);
      const nowOutside =
        isEnabled &&
        (distance > -(isOutside ? 380 : 300) ||
          (isSurroundedByOutside(player.x, player.y) && (distance > 0 || !isWater(player.x, player.y))));
      if (nowOutside != isOutside) {
        isOutside = nowOutside;
        button.classList.toggle('on', nowOutside);
        if (nowOutside && performance.now() - lastToastAt > 60000) {
          lastToastAt = performance.now();
          showToast('Дальше город кончается', 4000);
        }
      }
    },
  };
}
