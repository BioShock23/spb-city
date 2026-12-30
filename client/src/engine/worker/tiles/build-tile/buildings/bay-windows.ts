import { hash01 } from '../../../../shared/city/grid.ts';
import { buildingSeed } from '../../../geometry/buildings/kit.ts';
import type { BuildingParts } from '../buildings.ts';

/** эркеры: стены, каменный низ и крышка */
export function addBayWindows({ facade, edge, building, bayWindows, addWall, mesh }: Pick<BuildingParts, 'facade' | 'edge' | 'building' | 'bayWindows' | 'addWall' | 'mesh'>) {
  const { eaveY, buildingIndex, roofColor } = building;
  const { normalX, normalY } = edge;
  const { grid, pointAt, dirX, dirY, vertexAt } = facade;
  for (const [start, span, bays] of bayWindows) {
    const fromY = grid.firstFloorY + grid.floorHeight;
    const toY = eaveY;
    const chamfer = bays > 1 && hash01(buildingSeed(buildingIndex), 34) < 0.5 ? 0.75 : 0;
    const rootLeft = pointAt(start, 0);
    const frontLeft = pointAt(start + chamfer, 0.95);
    const frontRight = pointAt(start + span - chamfer, 0.95);
    const rootRight = pointAt(start + span, 0);
    const chamferAngle = chamfer ? 28 : 60;
    const stoneColor = [206, 196, 176];
    const capColor = roofColor;
    addWall(...rootLeft, ...frontLeft, fromY, toY, 6, 0, chamferAngle);
    addWall(...frontLeft, ...frontRight, fromY, toY, 7, chamferAngle, chamferAngle);
    addWall(...frontRight, ...rootRight, fromY, toY, 5, chamferAngle, 0);
    const corbelY = fromY - 0.75;
    const corbelLeft = pointAt(start + 0.35, 0.02);
    const corbelRight = pointAt(start + span - 0.35, 0.02);
    const underNormal = [normalX, -0.6, -normalY];
    const leftNormal = [-dirX, -0.5, dirY];
    const rightNormal = [dirX, -0.5, -dirY];
    mesh.quad(
      vertexAt(corbelLeft, corbelY, underNormal, stoneColor),
      vertexAt(corbelRight, corbelY, underNormal, stoneColor),
      vertexAt(frontRight, fromY, underNormal, stoneColor),
      vertexAt(frontLeft, fromY, underNormal, stoneColor),
    );
    mesh.quad(
      vertexAt(rootLeft, fromY, leftNormal, stoneColor),
      vertexAt(corbelLeft, corbelY, leftNormal, stoneColor),
      vertexAt(frontLeft, fromY, leftNormal, stoneColor),
      vertexAt(frontLeft, fromY, leftNormal, stoneColor),
    );
    mesh.quad(
      vertexAt(corbelRight, corbelY, rightNormal, stoneColor),
      vertexAt(rootRight, fromY, rightNormal, stoneColor),
      vertexAt(frontRight, fromY, rightNormal, stoneColor),
      vertexAt(frontRight, fromY, rightNormal, stoneColor),
    );
    const capBackLeft = pointAt(start - 0.3, -1.3);
    const capFrontLeft = pointAt(start + chamfer - 0.3, 0.95 + 0.5);
    const capFrontRight = pointAt(start + span - chamfer + 0.3, 0.95 + 0.5);
    const capBackRight = pointAt(start + span + 0.3, -1.3);
    const capNormal = [normalX * 0.3, 0.9, -normalY * 0.3];
    const capLow = toY + 0.06;
    const capHigh = toY + 0.62;
    mesh.quad(
      vertexAt(capFrontLeft, capLow, capNormal, capColor, 3),
      vertexAt(capFrontRight, capLow, capNormal, capColor, 3),
      vertexAt(capBackRight, capHigh, capNormal, capColor, 3),
      vertexAt(capBackLeft, capHigh, capNormal, capColor, 3),
    );
    for (const [back, front] of [
      [capBackLeft, capFrontLeft],
      [capBackRight, capFrontRight],
    ]) {
      mesh.quad(
        vertexAt(back, toY, leftNormal, stoneColor),
        vertexAt(front, toY, leftNormal, stoneColor),
        vertexAt(front, capLow, leftNormal, stoneColor),
        vertexAt(back, capHigh, leftNormal, stoneColor),
      );
    }
  }
}
