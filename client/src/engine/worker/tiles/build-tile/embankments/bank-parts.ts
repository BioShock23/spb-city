import { vectorLength } from '../../../../shared/math/vector-length.ts';
import { isNearMoikaRoad } from '../../../props/street-lamps.ts';
import { workerCityState } from '../../worker-city.ts';
import { addBox } from '../../../geometry/facades.ts';
import type { QuadCorners } from '../../tile-geometry.ts';
import type { Vec2 } from '../../../../shared/math/vec3.ts';
import type { BankParts } from '../embankments.ts';

/** травяной откос до воды и стык со следующим откосом */
export function addGrassSlope({
  nx,
  ny,
  groundMesh,
  bankVertex,
  ax,
  ay,
  bx,
  by,
  edgeLength,
  pond,
  next,
  pointCount,
  points,
  originX,
  originY,
}: Pick<BankParts, 'nx' | 'ny' | 'groundMesh' | 'bankVertex' | 'ax' | 'ay' | 'bx' | 'by' | 'edgeLength' | 'pond' | 'next' | 'pointCount' | 'points' | 'originX' | 'originY'>) {
  const slopeNormal = [nx * 0.6, 0.8, -ny * 0.6];
  groundMesh.quad(
    bankVertex(ax, ay, 0.12, 8, slopeNormal, [92, 104, 60], 0, 0),
    bankVertex(bx, by, 0.12, 8, slopeNormal, [92, 104, 60], edgeLength, 0),
    bankVertex(bx + nx * 3.2, by + ny * 3.2, -3, 8, slopeNormal, [92, 90, 66], edgeLength, 3),
    bankVertex(ax + nx * 3.2, ay + ny * 3.2, -3, 8, slopeNormal, [92, 90, 66], 0, 3),
  );
  groundMesh.indices.push(...groundMesh.indices.end(6).reverse());
  if (pond.bankKinds[next] == 1) {
    const third = (next + 1) % pointCount;
    const dx = points[third * 2] - originX - bx;
    const dy = points[third * 2 + 1] - originY - by;
    const nextLength = vectorLength(dx, dy);
    if (nextLength > 0.1) {
      const nextNx = -dy / nextLength;
      const nextNy = dx / nextLength;
      const corner = bankVertex(bx, by, 0.12, 8, slopeNormal, [92, 104, 60], 0, 0);
      groundMesh.quad(
        corner,
        bankVertex(bx + nx * 3.2, by + ny * 3.2, -3, 8, slopeNormal, [92, 90, 66], 0, 3),
        bankVertex(bx + nextNx * 3.2, by + nextNy * 3.2, -3, 8, [nextNx * 0.6, 0.8, -nextNy * 0.6], [92, 90, 66], 3.2, 3),
        corner,
      );
      groundMesh.indices.push(...groundMesh.indices.end(6).reverse());
    }
  }
}

/** гранитная стенка берега, у нулевой высоты добавлена полоса асфальта */
export function createBankWall({ ax, bx, edgeLength, ay, by, groundMesh, bankVertex, waterNormal, graniteColor, nx, ny }: Pick<BankParts, 'ax' | 'bx' | 'edgeLength' | 'ay' | 'by' | 'groundMesh' | 'bankVertex' | 'waterNormal' | 'graniteColor' | 'nx' | 'ny'>) {
  return (from: number, to: number, topY: number) => {
    if (to - from < 0.05) {
      return;
    }
    const start: Vec2 = [ax + ((bx - ax) * from) / edgeLength, ay + ((by - ay) * from) / edgeLength];
    const end: Vec2 = [ax + ((bx - ax) * to) / edgeLength, ay + ((by - ay) * to) / edgeLength];
    groundMesh.quad(
      bankVertex(...end, -4, 2, waterNormal, graniteColor, to, -4),
      bankVertex(...start, -4, 2, waterNormal, graniteColor, from, -4),
      bankVertex(...start, topY, 2, waterNormal, graniteColor, from, topY),
      bankVertex(...end, topY, 2, waterNormal, graniteColor, to, topY),
    );
    groundMesh.indices.push(...groundMesh.indices.end(6).reverse());
    if (!topY) {
      const asphalt = [70, 71, 74];
      const strip: QuadCorners = [
        bankVertex(...start, 0.01, 0, [0, 1, 0], asphalt, from, 0),
        bankVertex(...end, 0.01, 0, [0, 1, 0], asphalt, to, 0),
        bankVertex(end[0] + nx * 1.1, end[1] + ny * 1.1, 0.01, 0, [0, 1, 0], asphalt, to, 1.1),
        bankVertex(start[0] + nx * 1.1, start[1] + ny * 1.1, 0.01, 0, [0, 1, 0], asphalt, from, 1.1),
      ];
      groundMesh.quad(...strip);
    }
  };
}

/** парапет вдоль берега, у третьего вида набережной с чугунной решёткой */
export function createParapet({
  bankKind,
  parapetSegments,
  originX,
  originY,
  nx,
  ny,
  groundMesh,
  bankVertex,
  waterNormal,
  graniteColor,
  tile,
}: Pick<BankParts, 'bankKind' | 'parapetSegments' | 'originX' | 'originY' | 'nx' | 'ny' | 'groundMesh' | 'bankVertex' | 'waterNormal' | 'graniteColor' | 'tile'>) {
  return (ax: number, ay: number, bx: number, by: number, span: number) => {
    const thickness = bankKind == 2 ? 0.42 : 0.5;
    const height = bankKind == 2 ? 1.05 : 0.35;
    parapetSegments.push(ax + originX, ay + originY, bx + originX, by + originY, thickness, bankKind == 3 ? 1.2 : height, nx, ny);
    const extendX = ((bx - ax) / span) * 0.2;
    const extendY = ((by - ay) / span) * 0.2;
    const start: Vec2 = [ax - extendX, ay - extendY];
    const end: Vec2 = [bx + extendX, by + extendY];
    const backNormal = [-nx, 0, ny];
    const up = [0, 1, 0];
    groundMesh.quad(
      bankVertex(...end, 0.1, 2, waterNormal, graniteColor, span, 0.1),
      bankVertex(...start, 0.1, 2, waterNormal, graniteColor, 0, 0.1),
      bankVertex(...start, height, 2, waterNormal, graniteColor, 0, height),
      bankVertex(...end, height, 2, waterNormal, graniteColor, span, height),
    );
    groundMesh.quad(
      bankVertex(start[0] - nx * thickness, start[1] - ny * thickness, 0, 2, backNormal, graniteColor, 0, 0),
      bankVertex(end[0] - nx * thickness, end[1] - ny * thickness, 0, 2, backNormal, graniteColor, span, 0),
      bankVertex(end[0] - nx * thickness, end[1] - ny * thickness, height, 2, backNormal, graniteColor, span, height),
      bankVertex(start[0] - nx * thickness, start[1] - ny * thickness, height, 2, backNormal, graniteColor, 0, height),
    );
    groundMesh.quad(
      bankVertex(...start, height, 2, up, graniteColor, 0, 0),
      bankVertex(start[0] - nx * thickness, start[1] - ny * thickness, height, 2, up, graniteColor, 0, thickness),
      bankVertex(end[0] - nx * thickness, end[1] - ny * thickness, height, 2, up, graniteColor, span, thickness),
      bankVertex(...end, height, 2, up, graniteColor, span, 0),
    );
    if (bankKind == 3) {
      const railColor = [30, 40, 38];
      const halfThickness = thickness / 2;
      const railStyle = isNearMoikaRoad(workerCityState.roadsByTileWorkerCity.get(tile) || [], ax + originX, ay + originY) ? 2 : 4;
      const rail: QuadCorners = [
        bankVertex(ax - nx * halfThickness, ay - ny * halfThickness, height, 10, backNormal, railColor, 0, railStyle + 0.1),
        bankVertex(bx - nx * halfThickness, by - ny * halfThickness, height, 10, backNormal, railColor, span, railStyle + 0.1),
        bankVertex(bx - nx * halfThickness, by - ny * halfThickness, height + 0.88, 10, backNormal, railColor, span, railStyle + 1),
        bankVertex(ax - nx * halfThickness, ay - ny * halfThickness, height + 0.88, 10, backNormal, railColor, 0, railStyle + 1),
      ];
      groundMesh.quad(...rail);
      groundMesh.quad(rail[1], rail[0], rail[3], rail[2]);
    }
  };
}

/** спуск к воде посередине края, парапет разорван с двух сторон */
export function addWaterStairs({ bx, ax, edgeLength, by, ay, nx, ny, graniteColor, stairSpots, originX, originY, groundMesh, addParapet }: Pick<BankParts, 'bx' | 'ax' | 'edgeLength' | 'by' | 'ay' | 'nx' | 'ny' | 'graniteColor' | 'stairSpots' | 'originX' | 'originY' | 'groundMesh' | 'addParapet'>) {
  const dirX = (bx - ax) / edgeLength;
  const dirY = (by - ay) / edgeLength;
  const middle = edgeLength / 2;
  const angle = Math.atan2(dirY, dirX);
  const pointAt = (along: number, out: number): Vec2 => [ax + dirX * along + nx * out, ay + dirY * along + ny * out];
  const addStone = (along: number, out: number, baseY: number, halfLength: number, halfWidth: number, height: number, color = graniteColor) => {
    const point = pointAt(along, out);
    if (baseY == -4 && along == middle) {
      stairSpots.push(point[0] + originX, point[1] + originY, nx, ny);
    }
    addBox(groundMesh, point[0], point[1], baseY, angle, halfLength, halfWidth, height, color, 2);
  };
  addParapet(ax, ay, ...pointAt(middle - 2.2, 0), middle - 2.2);
  addParapet(...pointAt(middle + 2.2, 0), bx, by, middle - 2.2);
  addStone(middle, 2.1, -4, 2.6, 2.1, 4.14);
  for (const side of [-1, 1]) {
    for (let step = 0; step < 9; step++) {
      addStone(middle + side * (2.8 + step * 0.42), 1.6, -4, 0.22, 1.6, 4 - 0.02 - step * 0.19);
    }
    addStone(middle + side * 8.6, 2.1, -4, 2.4, 2.1, 2.35);
    addStone(middle + side * 2.6, 3.95, -0.1, 0.28, 0.28, 1.25);
    addStone(middle + side * 2.4, 0.3, 0.1, 0.3, 0.45, 1.25);
  }
  addStone(middle, 4, 0.1, 2.6, 0.2, 0.95);
}
