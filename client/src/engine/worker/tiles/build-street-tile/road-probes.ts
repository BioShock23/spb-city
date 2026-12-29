// @ts-nocheck
import { vectorLength } from '../../../shared/math/vector-length.ts';

/** поиск ближайшей к точке проезжей дороги */
export function createNearestRoadFinder(roads: Road[]) {
  return (x: number, y: number, maxDistance) => {
    let best = maxDistance;
    let found = null;
    for (const road of roads) {
      if (road.roadClass > 4) {
        continue;
      }
      const path = road.points;
      for (let i = 0; i < path.length - 2; i += 2) {
        const dx = path[i + 2] - path[i];
        const dy = path[i + 3] - path[i + 1];
        const lengthSq = dx * dx + dy * dy || 1;
        let t = ((x - path[i]) * dx + (y - path[i + 1]) * dy) / lengthSq;
        t = t < 0 ? 0 : t > 1 ? 1 : t;
        const distance = vectorLength(path[i] + dx * t - x, path[i + 1] + dy * t - y);
        if (distance < best) {
          const segmentLength = Math.sqrt(lengthSq);
          best = distance;
          found = {
            x: path[i] + dx * t,
            y: path[i + 1] + dy * t,
            dx: dx / segmentLength,
            dy: dy / segmentLength,
            r: road,
            z: road.z ? road.z[i / 2] * (1 - t) + road.z[i / 2 + 1] * t : 0,
            distance,
          };
        }
      }
    }
    return found;
  };
}

/** проверка: точка на проезжей части */
export function createRoadwayTest(roads: Road[]) {
  return (x: number, y: number) => {
    for (const road of roads) {
      if (road.roadClass > 4) {
        continue;
      }
      const path = road.points;
      const reach = road.w / 2 + 0.1;
      for (let i = 0; i < path.length - 2; i += 2) {
        const dx = path[i + 2] - path[i];
        const dy = path[i + 3] - path[i + 1];
        let t = ((x - path[i]) * dx + (y - path[i + 1]) * dy) / (dx * dx + dy * dy || 1);
        t = t < 0 ? 0 : t > 1 ? 1 : t;
        if (vectorLength(path[i] + dx * t - x, path[i + 1] + dy * t - y) < reach) {
          return true;
        }
      }
    }
    return false;
  };
}
