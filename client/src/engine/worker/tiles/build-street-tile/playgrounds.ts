import { workerCityState } from '../worker-city.ts';
import { buildingHits } from '../ground-mask.ts';
import { hash01 } from '../../../shared/city/grid.ts';
import type { AddInstance, PlaceTest } from '../build-street-tile.ts';

/** детские площадки и качели */
export function placePlaygrounds(tile: number, isInTile: PlaceTest, addInstance: AddInstance) {
  for (const playground of workerCityState.areasByTile.get(tile) || []) {
    if (
      playground.kind != 1 ||
      !isInTile(playground.x, playground.y) ||
      [
        [0, 0],
        [3, 0],
        [-3, 0],
        [0, 3],
        [0, -3],
      ].some((offset) => buildingHits.in(tile, playground.x + offset[0], playground.y + offset[1]))
    ) {
      continue;
    }
    const cos = Math.cos(playground.a);
    const sin = Math.sin(playground.a);
    const roll = hash01(Math.round(playground.x), Math.round(playground.y));
    const shift = playground.lotLength > 13 ? playground.lotLength * 0.22 : 0;
    addInstance(
      'play',
      playground.x - cos * shift,
      playground.y - sin * shift,
      0.05,
      playground.a + (roll < 0.5 ? 0 : Math.PI),
      1,
      1,
      1,
      roll,
    );
    if (shift) {
      addInstance('swing', playground.x + cos * shift, playground.y + sin * shift, 0.05, playground.a, 1, 1, 1, roll);
    }
  }
}
