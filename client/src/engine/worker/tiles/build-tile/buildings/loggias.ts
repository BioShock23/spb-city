import { facadeGrid, balconyColumns, isInsideNeighbour } from '../../../geometry/facades.ts';
import type { Vec2 } from '../../../../shared/math/vec3.ts';
import type { BuildingParts } from '../buildings.ts';

/** лоджии панельного дома: три стенки и плиты сверху и снизу */
export function addLoggias({ edge, building, tile, addWall, mesh, originX, originY }: Pick<BuildingParts, 'edge' | 'building' | 'tile' | 'addWall' | 'mesh' | 'originX' | 'originY'>) {
  const { eaveY, baseY, baseStyle, roll, facadeKind, buildingIndex } = building;
  const { width, bx, ax, by, ay, isDoorWall, flags, normalX, normalY, archCode } = edge;
  const grid = facadeGrid(width, eaveY - baseY, baseStyle, roll, facadeKind);
  const dirX = (bx - ax) / width;
  const dirY = (by - ay) / width;
  const depth = facadeKind == 5 ? 1.2 : 1;
  const fromY = grid.firstFloorY + grid.floorHeight;
  const toY = grid.firstFloorY + grid.floorCount * grid.floorHeight;
  for (const [firstBay, bayCount] of balconyColumns(facadeKind, isDoorWall, grid, roll, flags)) {
    const start = firstBay * grid.bayWidth + 0.07;
    const span = bayCount * grid.bayWidth - 0.14;
    const pointAt = (along: number, out: number): Vec2 => [ax + dirX * along + normalX * out, ay + dirY * along + normalY * out];
    if (
      (archCode && Math.abs(((archCode - 1) >> 1) / 5 - start - span / 2) < span / 2 + 2) ||
      [
        [start, depth + 0.4],
        [start + span / 2, depth + 0.4],
        [start + span, depth + 0.4],
      ].some(([probeAlong, probeOut]) => isInsideNeighbour(tile, buildingIndex, ...pointAt(probeAlong, probeOut), fromY, toY))
    ) {
      continue;
    }
    const rootLeft = pointAt(start, 0);
    const frontLeft = pointAt(start, depth);
    const frontRight = pointAt(start + span, depth);
    const rootRight = pointAt(start + span, 0);
    addWall(...rootLeft, ...frontLeft, fromY, toY, 1);
    addWall(...frontLeft, ...frontRight, fromY, toY, 3);
    addWall(...frontRight, ...rootRight, fromY, toY, 2);
    const slabVertex = (along: number, out: number, y: number, normalY: number) => {
      const point = pointAt(along, out);
      return mesh.addVertex(point[0] - originX, y, -(point[1] - originY), 9, 0, normalY, 0, 186, 184, 178);
    };
    mesh.quad(
      slabVertex(start - 0.08, depth + 0.08, toY + 0.05, 1),
      slabVertex(start + span + 0.08, depth + 0.08, toY + 0.05, 1),
      slabVertex(start + span + 0.08, -0.05, toY + 0.05, 1),
      slabVertex(start - 0.08, -0.05, toY + 0.05, 1),
    );
    mesh.quad(
      slabVertex(start, -0.05, fromY, -1),
      slabVertex(start + span, -0.05, fromY, -1),
      slabVertex(start + span, depth, fromY, -1),
      slabVertex(start, depth, fromY, -1),
    );
  }
}
