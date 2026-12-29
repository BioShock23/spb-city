// @ts-nocheck
import { iceCoverAt } from '../../water/waves.ts';

export const playerIceAt = (x: number, y: number) => (iceCoverAt ? iceCoverAt(x, y) : 1);

/** где вода встала и держит человека */
export function createIceCover({ getConditions, waterLevel: getWaterLevel }) {
  const isFrozen = () => getConditions().win > 0.5 && getWaterLevel() < -1;
  const isOnIceAt = (x: number, y: number) => isFrozen() && playerIceAt(x, y) > 0.45;
  return { isFrozen, isOnIceAt };
}
