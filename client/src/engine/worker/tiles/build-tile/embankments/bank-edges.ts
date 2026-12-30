import { TILE_SIZE } from '../../../../shared/city/grid.ts';
import { vectorLength } from '../../../../shared/math/vector-length.ts';
import { workerCityState } from '../../worker-city.ts';
import type { WaterPolygon } from '../../../../shared/city/decode/roads-and-water.ts';

/** края берега без набережной короче семи метров: их не строят */
export const findShortGaps = (pond: WaterPolygon, originX: number, originY: number) => {
  const isOnTileBorder = (x: number, y: number) => x - originX < 0.3 || y - originY < 0.3 || originX + TILE_SIZE - x < 0.3 || originY + TILE_SIZE - y < 0.3;
  const points = pond.outline;
  const pointCount = points.length / 2;
  const gapEdges = new Set<number>();
  const isOpenEdge = (i: number) => {
    const bankKind = pond.bankKinds[(i + pointCount) % pointCount];
    return !bankKind || bankKind == 4;
  };
  for (let i = 0; i < pointCount; i++) {
    if (!isOpenEdge(i) && isOpenEdge(i - 1) && !isOnTileBorder(points[i * 2], points[i * 2 + 1])) {
      let j = i;
      let gapLength = 0;
      for (; !isOpenEdge(j) && j < i + pointCount && gapLength < 7; j++) {
        const a = j % pointCount;
        const b = (j + 1) % pointCount;
        gapLength += vectorLength(points[b * 2] - points[a * 2], points[b * 2 + 1] - points[a * 2 + 1]);
      }
      const gapEnd = j % pointCount;
      if (gapLength < 7 && !isOnTileBorder(points[gapEnd * 2], points[gapEnd * 2 + 1])) {
        for (let k = i; k < j; k++) {
          gapEdges.add(k % pointCount);
        }
      }
    }
  }
  return gapEdges;
};

/** куски края берега между мостами */
export const clipBankByBridges = (points: ArrayLike<number>, bankKinds: ArrayLike<number>, edge: number, edgeLength: number, tile: number) => {
  const pointCount = points.length / 2;
  const next = (edge + 1) % pointCount;
  const ax = points[edge * 2];
  const ay = points[edge * 2 + 1];
  const dirX = (points[next * 2] - ax) / edgeLength;
  const dirY = (points[next * 2 + 1] - ay) / edgeLength;
  const cuts: number[][] = [];
  for (const road of workerCityState.roadsByTileWorkerCity.get(tile) || []) {
    if (road.roadClass > 4) {
      continue;
    }
    const path = road.points;
    for (let i = 0; i < path.length - 2; i += 2) {
      const dx = path[i + 2] - path[i];
      const dy = path[i + 3] - path[i + 1];
      const segmentLength = vectorLength(dx, dy);
      const cross = dirX * dy - dirY * dx;
      const sine = Math.abs(cross) / (segmentLength + 1e-9);
      if (sine < 0.35) {
        continue;
      }
      const relX = path[i] - ax;
      const relY = path[i + 1] - ay;
      const along = (relX * dy - relY * dx) / cross;
      const t = (relX * dirY - relY * dirX) / cross;
      if (t < 0 || t > 1) {
        continue;
      }
      const halfCut = (road.w / 2 + 0.5) / sine;
      if (along < -halfCut || along > edgeLength + halfCut) {
        continue;
      }
      const deckZ = road.z ? road.z[i / 2] + (road.z[i / 2 + 1] - road.z[i / 2]) * t : 0;
      if (!(deckZ < -1 || deckZ > 1.2)) {
        cuts.push([along - halfCut, along + halfCut]);
      }
    }
  }
  if (!cuts.length) {
    return [[0, edgeLength]];
  }
  cuts.sort((a, b) => a[0] - b[0]);
  const isOpenEdge = (i: number) => {
    const bankKind = bankKinds[(i + pointCount) % pointCount];
    return !bankKind || bankKind == 4;
  };
  const pieces: number[][] = [];
  let cursor = 0;
  let wasCut = isOpenEdge(edge - 1);
  for (const [cutFrom, cutTo] of cuts) {
    if (cutFrom > cursor && !(wasCut && cutFrom - cursor < 7) && cutFrom - cursor > 0.6) {
      pieces.push([cursor, cutFrom]);
    }
    if (cutTo > cursor) {
      cursor = cutTo;
      wasCut = true;
    }
  }
  if (edgeLength - cursor > 0.6 && !(isOpenEdge(edge + 1) && edgeLength - cursor < 7)) {
    pieces.push([cursor, edgeLength]);
  }
  return pieces;
};
