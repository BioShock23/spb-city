import { iceCoverAt } from '../../water/waves.ts';
import type { WorldContext } from '../on-foot.ts';

export const playerIceAt = (x: number, y: number) => (iceCoverAt ? iceCoverAt(x, y) : 1);

export type IceCover = ReturnType<typeof createIceCover>;

/** где вода встала и держит человека */
export function createIceCover({ getConditions, waterLevel: getWaterLevel }: WorldContext) {
  const isFrozen = () => getConditions().win > 0.5 && getWaterLevel() < -1;
  const isOnIceAt = (x: number, y: number) => isFrozen() && playerIceAt(x, y) > 0.45;
  return { isFrozen, isOnIceAt };
}
