import { vectorLength } from '../../../shared/math/vector-length.ts';
import { workerCityState } from '../../tiles/worker-city.ts';
import type { NearbySegment, Road } from '../../../shared/city/decode/roads-and-water.ts';

const sidewalkWidthOf = (road: Road) =>
  road.roadClass == 6
    ? 0
    : road.isBridge
      ? road.in
        ? 3.1
        : road.roadClass == 5
          ? 0.6
          : road.isOverWater
            ? 2.2
            : 1
      : road.z && !road.in
        ? 1.6
        : 0;

/** попадает ли точка тротуара на чужую дорогу */
export function probeCrossingRoads(road: Road, segments: NearbySegment[], x: number, y: number, z: number, outX: number, outY: number, dirX: number, dirY: number) {
  let onCarriageway = false;
  let onPavement = false;
  let nearParallel = false;
  for (const segment of segments) {
    const other = segment[0];
    if (other === road) {
      continue;
    }
    const ax = segment[1];
    const ay = segment[2];
    const dx = segment[3];
    const dy = segment[4];
    const segmentLength = segment[5];
    const along = ((x - ax) * dx + (y - ay) * dy) / segmentLength;
    const halfWidth = other.w / 2;
    if (along < -halfWidth || along > segmentLength + halfWidth) {
      continue;
    }
    const t = Math.max(0, Math.min(1, along / segmentLength));
    const offX = ax + dx * t - x;
    const offY = ay + dy * t - y;
    const distance = vectorLength(offX, offY);
    const sidewalk = sidewalkWidthOf(other);
    if (distance > halfWidth + sidewalk + 1.6 || Math.abs(segment[6] + (segment[7] - segment[6]) * t - z) > (road.isBridge ? 1.3 : 0.12)) {
      continue;
    }
    const isParallel = Math.abs(dirX * dx + dirY * dy) / segmentLength > 0.9;
    if (!(isParallel && offX * outX + offY * outY < -(halfWidth + 0.1))) {
      if (other.roadClass != 6 && distance < halfWidth - 0.1) {
        onCarriageway = true;
      }
      if (!(along < -0.3 || along > segmentLength + 0.3)) {
        if (distance < halfWidth + sidewalk + 0.35 && !(road.roadClass == 6 && offX * outX + offY * outY < 0.3)) {
          onPavement = true;
        }
        if (other.roadClass != 6 && isParallel && distance < halfWidth + sidewalk + 1.5 && offX * outX + offY * outY > -0.2) {
          nearParallel = true;
        }
      }
    }
  }
  return [onCarriageway, onPavement, nearParallel];
}

/** отрезки других дорог внутри прямоугольника */
export const collectNearbySegments = (tile: number, ownRoad: Road, minX: number, minY: number, maxX: number, maxY: number) => {
  const found: NearbySegment[] = [];
  for (const other of workerCityState.roadsByTileWorkerCity.get(tile) || []) {
    if (other === ownRoad || other.own || (other.roadClass == 0 && !other.isBridge)) {
      continue;
    }
    const points = other.points;
    for (let i = 0; i < points.length - 2; i += 2) {
      if (
        Math.max(points[i], points[i + 2]) < minX ||
        Math.min(points[i], points[i + 2]) > maxX ||
        Math.max(points[i + 1], points[i + 3]) < minY ||
        Math.min(points[i + 1], points[i + 3]) > maxY
      ) {
        continue;
      }
      const dx = points[i + 2] - points[i];
      const dy = points[i + 3] - points[i + 1];
      const segmentLength = vectorLength(dx, dy);
      if (segmentLength > 0.05) {
        found.push([
          other,
          points[i],
          points[i + 1],
          dx,
          dy,
          segmentLength,
          other.z ? other.z[i / 2] : 0,
          other.z ? other.z[i / 2 + 1] : 0,
        ]);
      }
    }
  }
  return found;
};
