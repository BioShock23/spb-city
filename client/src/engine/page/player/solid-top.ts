import { tileIndexAt } from '../../shared/city/grid.ts';
import { groundHeightAt } from '../city/ground-height.ts';
import { tiles } from '../tiles/tile-streaming.ts';
import { floodState } from '../water/flood.ts';
import { collisionState, isInsideBuilding } from './collision.ts';
import { roofWalker } from './roof-mode.ts';

/** Верх города в точке: земля, вода, крыша, памятник (сесть нельзя) или плитка, которая ещё строится. */
export interface Surface {
  height: number;
  kind: 'ground' | 'water' | 'roof' | 'sight' | 'loading';
}

/** выше обычных крыш нет, а разбор крыш плитки стоит времени */
const ROOFS_BELOW = 160;
const LOWEST_ROOF = 2;

const roofAt = (x: number, y: number) => roofWalker.surfaceHeight(x, y, 1);

/** верх города в точке для того, кто на высоте height: { height, kind }, виды описаны в glide/flight.ts */
export function surfaceAt(x: number, y: number, height: number): Surface {
  const ground = groundHeightAt(x, y, height);
  const base = ground ?? floodState.waterLevel;
  const kind = ground === null || floodState.waterLevel > base ? 'water' : 'ground';
  const floor: Surface = { height: Math.max(base, floodState.waterLevel), kind };
  const sight = collisionState.landmarkTops.at(x, y);
  if (height > ROOFS_BELOW) {
    return sight > floor.height ? { height: sight, kind: 'sight' } : floor;
  }
  const tileIndex = tileIndexAt(x, y);
  if (tileIndex >= 0 && !tiles.has(tileIndex)) {
    return { height: Math.max(sight, floor.height), kind: 'loading' };
  }
  const roof = roofAt(x, y);
  if (roof > floor.height + LOWEST_ROOF && roof >= sight) {
    return { height: roof, kind: 'roof' };
  }
  return sight > floor.height + LOWEST_ROOF ? { height: sight, kind: 'sight' } : floor;
}

/** внутри ли точка дома, памятника или земли: туда не должна попасть камера */
export function isSolidAt(x: number, y: number, height: number) {
  if (height < (groundHeightAt(x, y, height) ?? floodState.waterLevel) + 0.25) {
    return true;
  }
  if (height > ROOFS_BELOW) {
    return height < collisionState.landmarkTops.at(x, y);
  }
  return height < collisionState.landmarkTops.at(x, y) || (isInsideBuilding(x, y) && height < roofAt(x, y) + 0.3);
}
