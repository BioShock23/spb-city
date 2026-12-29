import { vectorLength } from '../../../../shared/math/vector-length.ts';
import { wallDepth } from './dimensions.ts';

export type FacadeLayout = NonNullable<ReturnType<typeof layoutFacade>>;

interface SideFront {
  edgeLength: number;
  halfLength: number;
  midY: number;
  isPlainFront: boolean;
  isStartConvex: boolean;
  isEndConvex: boolean;
}

const isConvexTurn = (edge: number[], nextEdge: number[]) =>
  (edge[2] - edge[0]) * (nextEdge[3] - nextEdge[1]) - (edge[3] - edge[1]) * (nextEdge[2] - nextEdge[0]) > 0;

/** места окон, колонн, фронтонов и арок на длинном главном фасаде */
const layoutMainFront = () => {
  const windowOffsets: number[] = [];
  const columnOffsets: number[] = [];
  const pediments: number[][] = [];
  const archOffsets: number[] = [];
  for (const side of [1, -1]) {
    pediments.push([side * 31, 5]);
    archOffsets.push(side * 9.8);
    columnOffsets.push(side * 37.4, side * 36.1, side * 33.2, side * 28.8, side * 24.6, side * 13.6, side * 12.2, side * 7.2, side * 5.8);
  }
  archOffsets.push(0);
  for (const side of [1, -1]) {
    windowOffsets.push(side * 34.9, side * 31, side * 26.7, side * 22.3, side * 19, side * 15.7);
  }
  return { windowOffsets, columnOffsets, pediments, archOffsets };
};

/** места окон, колонн и фронтонов на обычном фасаде */
const layoutSideFront = ({ edgeLength, halfLength, midY, isPlainFront, isStartConvex, isEndConvex }: SideFront) => {
  const windowOffsets: number[] = [];
  const columnOffsets: number[] = [];
  const pediments: number[][] = [];
  if (!(edgeLength < 3.2)) {
    const bayCount = Math.max(1, Math.round((edgeLength - 1) / 4.15));
    const bayWidth = (edgeLength - 1.6) / bayCount;
    const hasDenseColumns = midY > 195 || edgeLength < 17;
    for (let i = 0; i < bayCount; i++) {
      windowOffsets.push(-halfLength + 0.8 + (i + 0.5) * bayWidth);
    }
    if (edgeLength > 5.6 && !isPlainFront) {
      for (let i = 0; i <= bayCount; i++) {
        if ((i == 0 && !isStartConvex) || (i == bayCount && !isEndConvex) || (i && i < bayCount && !hasDenseColumns && i % 3)) {
          continue;
        }
        const x = -halfLength + 0.8 + i * bayWidth;
        columnOffsets.push(i == 0 ? x + 0.15 : i == bayCount ? x - 0.15 : x);
      }
      if (edgeLength > 14 && isStartConvex && isEndConvex && bayCount > 2) {
        for (const side of [1, -1]) {
          columnOffsets.push(side * (halfLength - 2.15));
        }
      }
      if (edgeLength > 11 && edgeLength < 17 && isStartConvex && isEndConvex) {
        pediments.push([0, 4.6]);
      }
    }
  }
  return { windowOffsets, columnOffsets, pediments, archOffsets: [] as number[] };
};

/** разметка одного фасада по ребру контура, null для слишком короткого */
export const layoutFacade = (edges: number[][], edgeIndex: number) => {
  const edge = edges[edgeIndex];
  const [x0, y0, x1, y1] = edge;
  const edgeLength = vectorLength(x1 - x0, y1 - y0);
  if (edgeLength < 1) {
    return null;
  }
  const isStartConvex = isConvexTurn(edges[(edgeIndex + edges.length - 1) % edges.length], edge);
  const isEndConvex = isConvexTurn(edge, edges[(edgeIndex + 1) % edges.length]);
  const midX = (x0 + x1) / 2;
  const midY = (y0 + y1) / 2;
  const halfLength = edgeLength / 2;
  const isMainFront = edgeLength > 70;
  const isPlainFront = x0 + x1 > -160 && midX > -80 && midX < -5 && midY > 165 && midY < 255;
  const { windowOffsets, columnOffsets, pediments, archOffsets } = isMainFront
    ? layoutMainFront()
    : layoutSideFront({ edgeLength, halfLength, midY, isPlainFront, isStartConvex, isEndConvex });
  const arches = archOffsets.map((x) => [x, x ? 4 : 5.6, x ? 7.7 : 8.7]).sort((archA, archB) => archA[0] - archB[0]);
  const wallEnd = halfLength + (isEndConvex ? wallDepth : 0);
  columnOffsets.sort((a, b) => a - b);
  return {
    edgeIndex,
    midX,
    midY,
    yaw: (Math.atan2(y1 - y0, x1 - x0) * 180) / Math.PI,
    halfLength,
    wallEnd,
    isStartConvex,
    isEndConvex,
    isMainFront,
    isPlainFront,
    windowOffsets,
    columnOffsets,
    pediments,
    arches,
  };
};
