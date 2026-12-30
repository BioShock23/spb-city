import { vectorLength } from '../../shared/math/vector-length.ts';
import type { City } from '../../shared/city/decode.ts';

/** превращает бордюры дорог в отрезки в плане */
export const collectCurbSegments = (city: City) => {
  const segments = [];
  for (let i = 0; i < city.roads.length; i++) {
    const road = city.roads[i];
    if (road.bord) {
      for (let k = 0; k < road.bord.length; k++) {
        const side = road.bord[k][0];
        const fromIndex = road.bord[k][1];
        const toIndex = road.bord[k][2];
        const points = road.points;
        const edgePoint = (index: number) => {
          const prev = Math.max(0, index - 1) * 2;
          const next = Math.min(points.length / 2 - 1, index + 1) * 2;
          const scale = (vectorLength(points[next] - points[prev], points[next + 1] - points[prev + 1]) / road.w) * 2 * side;
          return [
            points[index * 2] - (points[next + 1] - points[prev + 1]) / scale,
            points[index * 2 + 1] + (points[next] - points[prev]) / scale,
          ];
        };
        for (let i = fromIndex | 0; i < toIndex; i++) {
          const start = edgePoint(i);
          const end = edgePoint(i + 1);
          const pointBetween = (t: number) => [start[0] + (end[0] - start[0]) * t, start[1] + (end[1] - start[1]) * t];
          segments.push([...pointBetween(Math.max(0, fromIndex - i)), ...pointBetween(Math.min(1, toIndex - i))]);
        }
      }
    }
  }
  return segments;
};
