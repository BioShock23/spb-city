// @ts-nocheck
import { facadeGrid } from '../../../geometry/facades.ts';

/** сетка окон и перевод точек фасада в координаты города */
export function createFacadeFrame({ edge, building, mesh, originX, originY }) {
  const { eaveY, baseY, baseStyle, roll } = building;
  const { width, bx, ax, by, ay, normalX, normalY } = edge;
  const grid = facadeGrid(width, eaveY - baseY, baseStyle, roll);
  const dirX = (bx - ax) / width;
  const dirY = (by - ay) / width;
  const pointAt = (along: number, out: number) => [ax + dirX * along + normalX * out, ay + dirY * along + normalY * out];
  const vertexAt = (point: number[], y, normal, color, material = 9) =>
    mesh.addVertex(point[0] - originX, y, -(point[1] - originY), material, ...normal, ...color);
  return { grid, dirX, dirY, pointAt, vertexAt };
}
