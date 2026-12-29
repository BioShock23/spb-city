import { vectorLength } from '../../shared/math/vector-length.js';

const addressSpotOverrides = {
  'улица Типанова|22': [1407, -9714, 1407.45, -9718.3, -0.17],
  'проспект Маршала Блюхера|57 к3': [6096.6, 3713.6, 6096.6, 3723.3, 0.06],
};

/** выбор дома по номеру и точка перед фасадом */
export function createAddressLocator({ C: city, roadsNear, inB: isInBuilding, inSol: isInSolid, ground: groundHeight, water: isWater }) {
  const buildings = city.B;
  const footprintInfo = (building) => {
    const first = buildings.ring[buildings.r0[building]];
    const end = buildings.ring[buildings.r0[building] + 1];
    let cx = 0;
    let cy = 0;
    let doubleArea = 0;
    for (let i = first; i < end; i++) {
      const j = i + 1 < end ? i + 1 : first;
      cx += buildings.px[i] / (end - first);
      cy += buildings.py[i] / (end - first);
      doubleArea += buildings.px[i] * buildings.py[j] - buildings.px[j] * buildings.py[i];
    }
    return {
      a: first,
      z: end,
      x: cx,
      y: cy,
      s: Math.abs(doubleArea) / 2,
    };
  };
  const closestOnSegment = (segment, x, y) => {
    const dx = segment[2] - segment[0];
    const dy = segment[3] - segment[1];
    const t = Math.max(0, Math.min(1, ((x - segment[0]) * dx + (y - segment[1]) * dy) / (dx * dx + dy * dy + 1e-9)));
    return [segment[0] + dx * t, segment[1] + dy * t];
  };
  const roadSegmentsNear = (x, y, accepts) => {
    const segments = [];
    for (const road of roadsNear(x, y, 1)) {
      if (accepts(road)) {
        for (let i = 0, points = road.p; i < points.length - 2; i += 2) {
          segments.push([points[i], points[i + 1], points[i + 2], points[i + 3], road.w / 2]);
        }
      }
    }
    return segments;
  };
  const isSightClear = (x, y, x2, y2) => {
    const distance = vectorLength(x2 - x, y2 - y);
    for (let s = 0; s < distance; s += 1.5) {
      if (isInBuilding(x + ((x2 - x) * s) / distance, y + ((y2 - y) * s) / distance)) {
        return false;
      }
    }
    return true;
  };
  const facadeWalls = (building, segments) => {
    const { a: first, z: end } = footprintInfo(building);
    const walls = [];
    if (segments.length) {
      for (let i = first; i < end; i++) {
        const j = i + 1 < end ? i + 1 : first;
        const dx = buildings.px[j] - buildings.px[i];
        const dy = buildings.py[j] - buildings.py[i];
        const wallLength = vectorLength(dx, dy);
        if (wallLength < 3) {
          continue;
        }
        const x = (buildings.px[i] + buildings.px[j]) / 2;
        const y = (buildings.py[i] + buildings.py[j]) / 2;
        let normal = [dy / wallLength, -dx / wallLength];
        let bestGap = 1000000000;
        let bestPoint;
        if (isInBuilding(x + normal[0] * 0.6, y + normal[1] * 0.6)) {
          normal = [-normal[0], -normal[1]];
        }
        for (const segment of segments) {
          const foot = closestOnSegment(segment, x, y);
          const gap = vectorLength(foot[0] - x, foot[1] - y) - segment[4];
          if (gap < bestGap) {
            bestGap = gap;
            bestPoint = foot;
          }
        }
        const reach = vectorLength(bestPoint[0] - x, bestPoint[1] - y) || 1;
        if (
          bestGap < 60 &&
          ((bestPoint[0] - x) * normal[0] + (bestPoint[1] - y) * normal[1]) / reach > 0.75 &&
          isSightClear(x + normal[0] * 0.8, y + normal[1] * 0.8, x + normal[0] * Math.max(1, bestGap), y + normal[1] * Math.max(1, bestGap))
        ) {
          walls.push([wallLength, x, y, normal[0], normal[1], bestGap]);
        }
      }
    }
    return walls;
  };
  const ownStreetSegments = (building) => {
    const streetName = city.names[buildings.street[building] - 1];
    const footprint = footprintInfo(building);
    return roadSegmentsNear(footprint.x, footprint.y, (road) => city.names[road.nm - 1] == streetName);
  };
  const prominence = (building) => {
    const frontage = facadeWalls(building, ownStreetSegments(building)).reduce((sum, wall) => sum + wall[0] * (wall[5] < 30 ? 1 : 0.5), 0);
    const area = footprintInfo(building).s;
    return (
      area *
      Math.min(8, 2 + buildings.h[building] / 20) *
      (frontage > 6 ? Math.min(6, 1 + frontage / 12) : 0.25) *
      (frontage > 6 && area > 80 && buildings.h[building] > 20 ? 1000 : 1)
    );
  };
  return {
    pick: (matches, query) => {
      const rankNumber = (houseNumber) =>
        houseNumber == query || houseNumber.startsWith(query + '/') || houseNumber.startsWith(query + '-')
          ? 0
          : /^\d/.test(houseNumber.slice(query.length))
            ? 2
            : 1;
      const candidates = matches.map(([building, label, normalized]) => ({
        b: building,
        n: label,
        t: rankNumber(normalized),
        w: 0,
      }));
      for (const candidate of candidates) {
        if (candidate.t < 2) {
          candidate.w = prominence(candidate.b) * (/к\d/.test(candidate.n.replace(/\s/g, '')) ? 0.5 : 1);
        }
      }
      candidates.sort((a, b) => a.t - b.t || (a.t < 2 ? b.w - a.w : a.n.length - b.n.length));
      if (candidates[0] && candidates[0].t == 1 && /^\d+$/.test(query)) {
        candidates[0].n = query;
      }
      const seen = new Set();
      return candidates.filter((candidate) => !seen.has(candidate.n) && seen.add(candidate.n)).slice(0, 3);
    },
    spot: (building) => {
      const override = addressSpotOverrides[city.names[buildings.street[building] - 1] + '|' + city.nums[buildings.num[building]]];
      if (override) {
        return {
          x: override[0],
          y: override[1],
          X: override[2],
          Y: override[3],
          p: override[4],
          t: 9,
        };
      }
      const footprint = footprintInfo(building);
      const streetsAround = roadSegmentsNear(footprint.x, footprint.y, (road) => road.c > 0 && road.c < 5);
      for (const segments of [ownStreetSegments(building), streetsAround]) {
        const walls = facadeWalls(building, segments);
        if (!walls.length) {
          continue;
        }
        let weightSum = 0;
        let x = 0;
        let y = 0;
        for (const wall of walls) {
          const weight = wall[0] / (1 + wall[5] / 20);
          weightSum += weight;
          x += wall[1] * weight;
          y += wall[2] * weight;
        }
        x /= weightSum;
        y /= weightSum;
        walls.sort((a, b) => vectorLength(a[1] - x, a[2] - y) - a[0] * 0.4 - vectorLength(b[1] - x, b[2] - y) + b[0] * 0.4);
        const isStandable = (x, y) => {
          for (const [dx, dy] of [
            [0, 0],
            [1, 0],
            [-1, 0],
            [0, 1],
            [0, -1],
          ]) {
            if (isInBuilding(x + dx, y + dy) || isInSolid(x + dx, y + dy) || isWater(x + dx * 2, y + dy * 2)) {
              return false;
            }
          }
          for (const segment of streetsAround) {
            const foot = closestOnSegment(segment, x, y);
            if (vectorLength(foot[0] - x, foot[1] - y) < segment[4] + 0.5) {
              return false;
            }
          }
          return groundHeight(x, y, 30) !== null;
        };
        let fallback = null;
        for (const wall of walls.slice(0, 6)) {
          const pointAtDistance = (distance) => [wall[1] + wall[3] * distance, wall[2] + wall[4] * distance];
          let nearDistance = 0;
          let farDistance = 0;
          for (let s = Math.max(2, Math.min(wall[5], 26) - 0.6); s >= 2 && !nearDistance; s -= 0.6) {
            if (isStandable(...pointAtDistance(s))) {
              nearDistance = s;
            }
          }
          if (nearDistance < 11) {
            for (let s = Math.max(11, wall[5] + 4); s < 46 && !farDistance; s += 0.35) {
              const point = pointAtDistance(s);
              if (isInBuilding(...point)) {
                break;
              }
              if (isStandable(...point)) {
                farDistance = s;
              }
            }
          }
          const chosenDistance = farDistance || nearDistance;
          if (chosenDistance) {
            const point = pointAtDistance(chosenDistance);
            const viewSpot = {
              x: point[0],
              y: point[1],
              X: wall[1],
              Y: wall[2],
              t: chosenDistance,
            };
            if (chosenDistance >= 7) {
              return viewSpot;
            }
            fallback ||= viewSpot;
          }
        }
        if (fallback) {
          return fallback;
        }
      }
      return null;
    },
    box: footprintInfo,
  };
}
