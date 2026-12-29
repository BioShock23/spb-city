import { vectorLength } from '../math/vector-length.ts';
import { hash01 } from './grid.ts';
import type { Coords } from '../math/vec3.ts';
import type { Road } from './decode/roads-and-water.ts';

export const railwayBridgeLine = [6071, -4020, 6517, -3528];

/** по берегам считает длину, опоры и ширину моста */
export const railwayBridgeSpan = (isWater: (x: number, y: number) => unknown) => {
  const [startX, startY, endX, endY] = railwayBridgeLine;
  const lineLength = vectorLength(endX - startX, endY - startY);
  const directionX = (endX - startX) / lineLength;
  const directionY = (endY - startY) / lineLength;
  let startOffset = 0;
  let endOffset = lineLength;
  for (; startOffset < lineLength && !isWater(startX + directionX * startOffset, startY + directionY * startOffset);) {
    startOffset += 4;
  }
  for (; endOffset > startOffset && !isWater(startX + directionX * endOffset, startY + directionY * endOffset);) {
    endOffset -= 4;
  }
  startOffset -= 14;
  endOffset += 14;
  const spanCount = Math.round((endOffset - startOffset) / 62);
  const pierOffsets: number[] = [];
  for (let i = 1; i < spanCount; i++) {
    pierOffsets.push(startOffset + ((endOffset - startOffset) * i) / spanCount);
  }
  return {
    startX,
    startY,
    dirX: directionX,
    dirY: directionY,
    startAlong: startOffset,
    endAlong: endOffset,
    spanCount,
    piers: pierOffsets,
    halfWidth: 17.5,
  };
};

/** есть ли у ребра набережной спуск к воде */
export const hasEmbankmentStairs = (outline: Coords, edgeIndex: number, roads: Road[]) => {
  const cornerCount = outline.length / 2;
  const nextIndex = (edgeIndex + 1) % cornerCount;
  const startX = outline[edgeIndex * 2];
  const startY = outline[edgeIndex * 2 + 1];
  const endX = outline[nextIndex * 2];
  const endY = outline[nextIndex * 2 + 1];
  if (vectorLength(endX - startX, endY - startY) <= 64 || hash01(startX, startY) >= 0.6) {
    return false;
  }
  const middleX = (startX + endX) / 2;
  const middleY = (startY + endY) / 2;
  return !roads.some((road) => {
    if (!road.isBridge) {
      return false;
    }
    const roadPoints = road.points;
    for (let i = 0; i < roadPoints.length - 2; i += 2) {
      const dx = roadPoints[i + 2] - roadPoints[i];
      const dy = roadPoints[i + 3] - roadPoints[i + 1];
      const t = Math.max(0, Math.min(1, ((middleX - roadPoints[i]) * dx + (middleY - roadPoints[i + 1]) * dy) / (dx * dx + dy * dy || 1)));
      if (vectorLength(roadPoints[i] + dx * t - middleX, roadPoints[i + 1] + dy * t - middleY) < road.w / 2 + 16) {
        return true;
      }
    }
    return false;
  });
};
