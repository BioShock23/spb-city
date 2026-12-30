import { clothThickness } from '../body/cloth.ts';
import { getTorsoEllipse } from '../body/torso-shape.ts';
import type { BodyOptions } from '../body/outfit.ts';

export const torsoBones = [1, 1, 0];

export const rightHandBones = [21, 21, 0];

export const rollingBones = [13, 13, 0];

/** z одежды на груди: на неё ложатся ремни и камера */
export function getChestSurfaceZ(person: BodyOptions, x: number, y: number, margin = 0.006) {
  const [halfWidth, halfDepth, centerZ] = getTorsoEllipse(person, y);
  const thickness = clothThickness[person.wear || 'zip'];
  const ratio = Math.min(0.94, Math.abs(x) / (halfWidth + thickness));
  return halfDepth + (centerZ + thickness) * Math.sqrt(1 - ratio * ratio) + margin;
}
