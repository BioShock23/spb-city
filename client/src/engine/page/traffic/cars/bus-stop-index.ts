import { vectorLength } from '../../../shared/math/vector-length.ts';
import type { City } from '../../../shared/city/decode.ts';
import type { StreetNode } from '../../../shared/city/decode/roads-and-water.ts';
import type { GraphEdge } from './road-nodes.ts';

const { abs } = Math;

const BUS_STOP = 2;

/** ищет автобусные остановки вдоль участка дороги */
export function createBusStopIndex(city: City) {
  const busStopGrid = new Map<number, StreetNode[]>();
  const busStopCellKey = (x: number, y: number) => Math.floor(x / 30) * 4099 + Math.floor(y / 30);
  for (const poi of city.streetNodes) {
    if (poi[0] == BUS_STOP) {
      const key = busStopCellKey(poi[1], poi[2]);
      if (busStopGrid.has(key)) {
        busStopGrid.get(key)!.push(poi);
      } else {
        busStopGrid.set(key, [poi]);
      }
    }
  }

  return function busStopsAlongEdge(edge: GraphEdge, direction: number) {
    const pts = edge.r.points;
    const stops: number[] = [];
    const seen = new Set<StreetNode>();
    let along = 0;
    for (let i = edge.a; i < edge.b; i++) {
      const ax = pts[i * 2];
      const ay = pts[i * 2 + 1];
      const dx = pts[i * 2 + 2] - ax;
      const dy = pts[i * 2 + 3] - ay;
      const segmentLength = vectorLength(dx, dy) || 1;
      for (let step = 0; step <= segmentLength + 15; step += 15) {
        for (let cellDx = -1; cellDx < 2; cellDx++) {
          for (let cellDy = -1; cellDy < 2; cellDy++) {
            for (const stop of busStopGrid.get(
              busStopCellKey(ax + (dx / segmentLength) * step + cellDx * 30, ay + (dy / segmentLength) * step + cellDy * 30),
            ) || []) {
              if (seen.has(stop)) {
                continue;
              }
              const relX = stop[1] - ax;
              const relY = stop[2] - ay;
              const alongSegment = (relX * dx + relY * dy) / segmentLength;
              const sideOffset = ((relX * dy - relY * dx) / segmentLength) * direction;
              if (alongSegment >= 0 && alongSegment < segmentLength && sideOffset > edge.r.w / 2 - 2 && sideOffset < edge.r.w / 2 + 8) {
                seen.add(stop);
                if (!stops.some((existing) => abs(existing - along - alongSegment) < 30)) {
                  stops.push(along + alongSegment);
                }
              }
            }
          }
        }
      }
      along += segmentLength;
    }
    return stops;
  };
}
