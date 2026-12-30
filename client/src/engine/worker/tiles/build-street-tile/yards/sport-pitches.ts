import { workerCityState } from '../../worker-city.ts';
import { hasNestedAreaAcrossTiles, ringArea } from '../../ground-mask.ts';
import { vectorLength } from '../../../../shared/math/vector-length.ts';
import { TILE_SIZE } from '../../../../shared/city/grid.ts';
import { addBox } from '../../../geometry/facades.ts';
import type { YardParts } from '../yards.ts';

/** разметка спортплощадок и ворота на тех, что похожи на поле */
export function addSportPitches({ tile, decals, originX, originY, solids }: Pick<YardParts, 'tile' | 'decals' | 'originX' | 'originY' | 'solids'>) {
  const greens = workerCityState.workerCity.greensByTile.get(tile) || [];
  for (const pitch of greens) {
    if (pitch.kind != 5 || pitch.hole || hasNestedAreaAcrossTiles(tile, pitch)) {
      continue;
    }
    const points = pitch.outline;
    const pointCount = points.length / 2;
    if (ringArea(points) < 200) {
      continue;
    }
    let isClipped = false;
    let longest = 0;
    let angle = 0;
    const vertexAt = (x: number, y: number) => decals.addVertex(x - originX, 0.172, -(y - originY), 6, 0, 1, 0, 225, 228, 224, 0, 0.5);
    for (let i = 0; i < pointCount; i++) {
      const next = (i + 1) % pointCount;
      const ax = points[i * 2];
      const ay = points[i * 2 + 1];
      const bx = points[next * 2];
      const by = points[next * 2 + 1];
      const edgeLength = vectorLength(bx - ax, by - ay);
      const dirX = (bx - ax) / edgeLength;
      const dirY = (by - ay) / edgeLength;
      if (!(edgeLength < 0.3)) {
        if (
          [
            [ax, bx, originX],
            [ax, bx, originX + TILE_SIZE],
            [ay, by, originY],
            [ay, by, originY + TILE_SIZE],
          ].some((border) => Math.abs(border[0] - border[2]) < 0.6 && Math.abs(border[1] - border[2]) < 0.6)
        ) {
          isClipped = true;
          continue;
        }
        if (edgeLength > longest) {
          longest = edgeLength;
          angle = Math.atan2(dirY, dirX);
        }
        decals.quad(
          vertexAt(ax - dirY * 0.07, ay + dirX * 0.07),
          vertexAt(ax + dirY * 0.07, ay - dirX * 0.07),
          vertexAt(bx + dirY * 0.07, by - dirX * 0.07),
          vertexAt(bx - dirY * 0.07, by + dirX * 0.07),
        );
      }
    }
    if (isClipped || pointCount > 6) {
      continue;
    }
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    let minU = 1000000000;
    let maxU = -1000000000;
    let minV = 1000000000;
    let maxV = -1000000000;
    for (let i = 0; i < pointCount; i++) {
      const u = points[i * 2] * cos + points[i * 2 + 1] * sin;
      const v = points[i * 2 + 1] * cos - points[i * 2] * sin;
      minU = Math.min(minU, u);
      maxU = Math.max(maxU, u);
      minV = Math.min(minV, v);
      maxV = Math.max(maxV, v);
    }
    const fieldLength = maxU - minU;
    const fieldWidth = maxV - minV;
    const middleV = (minV + maxV) / 2;
    if (fieldLength < 36 || fieldLength > 125 || fieldWidth < 17 || ringArea(points) < fieldLength * fieldWidth * 0.85) {
      continue;
    }
    const goalHalfWidth = fieldWidth > 40 ? 3.66 : 2.5;
    const goalHeight = fieldWidth > 40 ? 2.44 : 2;
    if (
      ![minU + 0.6, maxU - 0.6].some((u) =>
        workerCityState.extraClearSpots.some(
          (circle) =>
            vectorLength(u * cos - middleV * sin - circle[0], u * sin + middleV * cos - circle[1]) < circle[2] + goalHalfWidth + 1,
        ),
      )
    ) {
      for (const u of [minU + 0.6, maxU - 0.6]) {
        for (const offset of [-goalHalfWidth, goalHalfWidth]) {
          addBox(
            solids,
            u * cos - (middleV + offset) * sin - originX,
            u * sin + (middleV + offset) * cos - originY,
            0.1,
            angle,
            0.05,
            0.05,
            goalHeight,
            [225, 226, 224],
          );
        }
        addBox(
          solids,
          u * cos - middleV * sin - originX,
          u * sin + middleV * cos - originY,
          0.05 + goalHeight,
          angle,
          0.05,
          goalHalfWidth,
          0.1,
          [225, 226, 224],
        );
      }
    }
  }
}
