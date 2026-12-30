import { facadeGrid } from '../../../geometry/facades.ts';
import type { Vec2, Vec3 } from '../../../../shared/math/vec3.ts';
import type { BuildingParts } from '../buildings.ts';

export type FacadeFrame = ReturnType<typeof createFacadeFrame>;

/** сетка окон и перевод точек фасада в координаты города */
export function createFacadeFrame({ edge, building, mesh, originX, originY }: Pick<BuildingParts, 'edge' | 'building' | 'mesh' | 'originX' | 'originY'>) {
  const { eaveY, baseY, baseStyle, roll } = building;
  const { width, bx, ax, by, ay, normalX, normalY } = edge;
  const grid = facadeGrid(width, eaveY - baseY, baseStyle, roll);
  const dirX = (bx - ax) / width;
  const dirY = (by - ay) / width;
  const pointAt = (along: number, out: number): Vec2 => [ax + dirX * along + normalX * out, ay + dirY * along + normalY * out];
  const vertexAt = (point: number[], y: number, normal: number[], color: number[], material = 9) =>
    mesh.addVertex(point[0] - originX, y, -(point[1] - originY), material, ...(normal as Vec3), ...(color as Vec3));
  return { grid, dirX, dirY, pointAt, vertexAt };
}
