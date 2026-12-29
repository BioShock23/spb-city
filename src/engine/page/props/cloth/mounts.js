import { vectorLength } from '../../../shared/math/vector-length.js';

/** ищет, к чему крепить: растяжке нужны две стены друг напротив друга и дома не ниже девяти метров */
export function createMountSearch({ tileOf, segs: getWallSegments, C: city }) {
  const raycastWalls = (x, y, dirX, dirY, maxDistance) => {
    let hitDistance = maxDistance;
    const hitNormal = [0, 0];
    for (const tileKey of new Set([tileOf(x, y), tileOf(x + dirX * maxDistance, y + dirY * maxDistance)])) {
      for (const segment of getWallSegments(tileKey)) {
        if (
          Math.min(segment[0], segment[2]) > x + maxDistance ||
          Math.max(segment[0], segment[2]) < x - maxDistance ||
          Math.min(segment[1], segment[3]) > y + maxDistance ||
          Math.max(segment[1], segment[3]) < y - maxDistance
        ) {
          continue;
        }
        const ex = segment[2] - segment[0];
        const ey = segment[3] - segment[1];
        const denominator = dirX * ey - dirY * ex;
        if (Math.abs(denominator) < 0.000001) {
          continue;
        }
        const rayT = ((segment[0] - x) * ey - (segment[1] - y) * ex) / denominator;
        const segmentT = ((segment[0] - x) * dirY - (segment[1] - y) * dirX) / denominator;
        if (rayT > 0.05 && rayT < hitDistance && segmentT > 0.02 && segmentT < 0.98) {
          hitDistance = rayT;
          const segmentLength = vectorLength(ex, ey);
          hitNormal[0] = -ey / segmentLength;
          hitNormal[1] = ex / segmentLength;
        }
      }
    }
    if (hitDistance >= maxDistance) {
      return null;
    }
    if (hitNormal[0] * dirX + hitNormal[1] * dirY > 0) {
      hitNormal[0] *= -1;
      hitNormal[1] *= -1;
    }
    return [hitDistance, hitNormal[0], hitNormal[1]];
  };
  const buildingHeightAt = (x, y) => {
    const buildings = city.B;
    const tileKey = tileOf(x, y);
    const firstBuilding = buildings.t0[tileKey];
    if (!(firstBuilding >= 0)) {
      return 0;
    }
    for (let b = firstBuilding; b < firstBuilding + buildings.tn[tileKey]; b++) {
      if (buildings.mh[b] > 1) {
        continue;
      }
      const ringStart = buildings.ring[buildings.r0[b]];
      const ringEnd = buildings.ring[buildings.r0[b] + 1];
      if (Math.abs(buildings.px[ringStart] - x) > 150 || Math.abs(buildings.py[ringStart] - y) > 150) {
        continue;
      }
      let isInside = false;
      for (let i = ringStart, j = ringEnd - 1; i < ringEnd; j = i++) {
        if (
          buildings.py[i] > y != buildings.py[j] > y &&
          x < ((buildings.px[j] - buildings.px[i]) * (y - buildings.py[i])) / (buildings.py[j] - buildings.py[i]) + buildings.px[i]
        ) {
          isInside = !isInside;
        }
      }
      if (isInside) {
        return buildings.h[b] / 4;
      }
    }
    return 0;
  };
  const findMount = (kind, x, y, angle) => {
    const sinA = Math.sin(angle);
    const cosA = Math.cos(angle);
    if (kind == 11) {
      return [x, y, angle];
    }
    const hitAhead = raycastWalls(x, y, cosA, -sinA, 17);
    const hitBehind = raycastWalls(x, y, -cosA, sinA, 17);
    if (!hitAhead || !hitBehind || hitAhead[0] + hitBehind[0] > 30 || hitAhead[0] + hitBehind[0] < 9) {
      return null;
    }
    const endA = [x + cosA * hitAhead[0], y - sinA * hitAhead[0]];
    const endB = [x - cosA * hitBehind[0], y + sinA * hitBehind[0]];
    return Math.min(
      buildingHeightAt(endA[0] + cosA * 0.6, endA[1] - sinA * 0.6),
      buildingHeightAt(endB[0] - cosA * 0.6, endB[1] + sinA * 0.6),
    ) < 9
      ? null
      : [endA[0], endA[1], endB[0], endB[1], 7.4];
  };
  return findMount;
}
