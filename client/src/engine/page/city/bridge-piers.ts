import { vectorLength } from '../../shared/math/vector-length.ts';
import { isPierExcluded, isTroitskyBridge } from '../../shared/city/bridge-piers.ts';
import type { City } from '../../shared/city/decode.ts';

/** опоры мостов и проверка, занята ли ими точка воды */
export type PierIndex = ReturnType<typeof createPierIndex>;

export function createPierIndex(city: City) {
  const piers: number[][] = [];
  const grid = new Map<number, number[][]>();
  const cellKey = (i: number, j: number) => i * 8192 + j;
  const addPier = (x: number, y: number, dirX: number, dirY: number, halfAlong: number, halfAcross: number) => {
    const pier = [x, y, dirX, dirY, halfAlong, halfAcross];
    piers.push(pier);
    const reach = vectorLength(halfAlong, halfAcross);
    for (let i = Math.floor((x - reach) / 32); i <= (x + reach) / 32; i++) {
      for (let j = Math.floor((y - reach) / 32); j <= (y + reach) / 32; j++) {
        const key = cellKey(i, j);
        if (grid.has(key)) {
          grid.get(key)!.push(pier);
        } else {
          grid.set(key, [pier]);
        }
      }
    }
  };
  const addPiersAlongLine = (from: number[], to: number[], listPiers: (lengthM: number) => number[][]) => {
    const lengthM = vectorLength(to[0] - from[0], to[1] - from[1]);
    const direction = [(to[0] - from[0]) / lengthM, (to[1] - from[1]) / lengthM];
    for (const [along, halfAlong, halfAcross, sideShift = 0] of listPiers(lengthM)) {
      addPier(
        from[0] + direction[0] * along - direction[1] * sideShift,
        from[1] + direction[1] * along + direction[0] * sideShift,
        direction[0],
        direction[1],
        halfAlong,
        halfAcross,
      );
    }
  };
  for (const road of city.roads) {
    if (!road.isOverWater || !road.isBridge || city.names[road.nameIndex - 1] == 'Дворцовый мост' || isTroitskyBridge(city, road)) {
      continue;
    }
    const path = road.points;
    const pointCount = path.length / 2;
    const distances = [0];
    for (let i = 1; i < pointCount; i++) {
      distances.push(distances[i - 1] + vectorLength(path[i * 2] - path[i * 2 - 2], path[i * 2 + 1] - path[i * 2 - 1]));
    }
    const total = distances[pointCount - 1];
    const spans = total > 90 ? Math.max(1, Math.round(total / 48)) : 1;
    const halfWidth = road.w / 2 + (road.roadClass == 6 ? 0 : road.roadClass == 5 ? 0.6 : 2.2);
    for (let k = 1, segment = 0; k < spans; k++) {
      const distance = (total * k) / spans;
      for (; segment < pointCount - 2 && distances[segment + 1] <= distance;) {
        segment++;
      }
      const segmentLength = distances[segment + 1] - distances[segment] || 1;
      const t = (distance - distances[segment]) / segmentLength;
      const dirX = (path[segment * 2 + 2] - path[segment * 2]) / segmentLength;
      const dirY = (path[segment * 2 + 3] - path[segment * 2 + 1]) / segmentLength;
      const x = path[segment * 2] + dirX * segmentLength * t;
      const y = path[segment * 2 + 1] + dirY * segmentLength * t;
      if (!isPierExcluded(road, x, y)) {
        addPier(x, y, dirX, dirY, road.roadClass ? 1.7 : 1.1, road.roadClass ? halfWidth + 0.8 : Math.min(halfWidth * 0.6, 4.6));
      }
    }
  }
  addPiersAlongLine([751, 848], [543, 1337], () => [0, 1, 2, 3, 4, 5, 6, 7].map((i) => [22 + (i * 486) / 7, 2.3, 13.5, -0.55]));
  addPiersAlongLine([-507, 342.5], [-353, 134.5], (lengthM: number) => {
    const leftEdge = lengthM / 2 - 28;
    const rightEdge = lengthM / 2 + 28;
    return [
      [leftEdge - 86, 2.3, 17],
      [leftEdge - 43, 2.3, 17],
      [leftEdge - 3, 4.5, 17.8],
      [rightEdge + 3, 4.5, 17.8],
      [rightEdge + 43, 2.3, 17],
      [rightEdge + 86, 2.3, 17],
    ];
  });
  addPiersAlongLine([121.8, 1115.6], [219, 1200.4], (lengthM: number) => [[lengthM / 2, 4.8, 11, -14]]);
  addPiersAlongLine([4662, 402.5], [4862, 402.5], () => [
    [76, 3.6, 19],
    [124, 3.6, 19],
  ]);
  {
    const angle = (66 * Math.PI) / 180;
    const centerX = 1227.3;
    const centerY = 1823.5;
    for (const side of [-1, 1]) {
      addPier(centerX + Math.cos(-angle) * 28 * side, centerY + Math.sin(-angle) * 28 * side, Math.cos(-angle), Math.sin(-angle), 32, 7);
    }
  }
  const isAtPier = (x: number, y: number) => {
    const cell = grid.get(cellKey(Math.floor(x / 32), Math.floor(y / 32)));
    if (cell) {
      for (const [pierX, pierY, dirX, dirY, halfAlong, halfAcross] of cell) {
        const dx = x - pierX;
        const dy = y - pierY;
        if (Math.abs(dx * dirX + dy * dirY) < halfAlong && Math.abs(dy * dirX - dx * dirY) < halfAcross) {
          return true;
        }
      }
    }
    return false;
  };
  isAtPier.all = piers;
  return isAtPier;
}
