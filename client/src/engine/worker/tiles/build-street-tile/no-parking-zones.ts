import { workerCityState } from '../worker-city.ts';
import { TILE_SIZE, TILE_COLUMNS } from '../../../shared/city/grid.ts';
import { facadeEntranceSpots } from '../../geometry/facades.ts';
import { roadSegmentsAt } from '../tile-geometry.ts';
import { vectorLength } from '../../../shared/math/vector-length.ts';

/** проверка: точка у подъезда или входа в метро */
export function createEntranceTest(originX: number, originY: number, tile: number) {
  const entranceZones: number[][] = [];
  for (const node of workerCityState.workerCity.streetNodes) {
    if (
      node[0] == 4 &&
      node[1] > originX - 20 &&
      node[1] < originX + TILE_SIZE + 20 &&
      node[2] > originY - 20 &&
      node[2] < originY + TILE_SIZE + 20
    ) {
      entranceZones.push([node[1], node[2], 9]);
    }
  }
  for (const tileIndex of [tile, tile - 1, tile + 1, tile - TILE_COLUMNS, tile + TILE_COLUMNS]) {
    const first = workerCityState.workerCity.buildings.firstInTile[tileIndex];
    if (!(first >= 0)) {
      continue;
    }
    let segments: number[] | null = null;
    for (let buildingIndex = first; buildingIndex < first + workerCityState.workerCity.buildings.countInTile[tileIndex]; buildingIndex++) {
      const ringStart = workerCityState.workerCity.buildings.firstRing[buildingIndex];
      const x = workerCityState.workerCity.buildings.pointX[workerCityState.workerCity.buildings.ring[ringStart]];
      const y = workerCityState.workerCity.buildings.pointY[workerCityState.workerCity.buildings.ring[ringStart]];
      if (!(x < originX - 160 || x > originX + TILE_SIZE + 160 || y < originY - 160 || y > originY + TILE_SIZE + 160)) {
        for (const [x, y, nx, ny] of facadeEntranceSpots(buildingIndex, segments || (segments = roadSegmentsAt(tileIndex)))) {
          if (x > originX - 9 && x < originX + TILE_SIZE + 9 && y > originY - 9 && y < originY + TILE_SIZE + 9) {
            entranceZones.push([x + ny * 2.4, y - nx * 2.4, 4.3]);
          }
        }
      }
    }
  }
  return (x: number, y: number) =>
    entranceZones.some(
      (zone) => Math.abs(zone[0] - x) < zone[2] && Math.abs(zone[1] - y) < zone[2] && vectorLength(zone[0] - x, zone[1] - y) < zone[2],
    );
}

/** проверка: точка в парке или сквере, дыры учитываются */
export function createParkTest(tile: number) {
  const parks = (workerCityState.workerCity.greensByTile.get(tile) || [])
    .filter((green) => green.kind == 2 || green.kind == 3)
    .map((green) => {
      const points = green.outline;
      let minX = 1000000000;
      let minY = 1000000000;
      let maxX = -1000000000;
      let maxY = -1000000000;
      for (let i = 0; i < points.length; i += 2) {
        minX = Math.min(minX, points[i]);
        maxX = Math.max(maxX, points[i]);
        minY = Math.min(minY, points[i + 1]);
        maxY = Math.max(maxY, points[i + 1]);
      }
      return [minX, minY, maxX, maxY, points, green.hole] as const;
    });
  return (x: number, y: number) => {
    let inside = false;
    for (const [minX, minY, maxX, maxY, points, isHole] of parks) {
      if (x < minX || x > maxX || y < minY || y > maxY || !!isHole !== inside) {
        continue;
      }
      let hit = false;
      for (let i = 0, j = points.length - 2; i < points.length; j = i, i += 2) {
        if (
          points[i + 1] > y != points[j + 1] > y &&
          x < ((points[j] - points[i]) * (y - points[i + 1])) / (points[j + 1] - points[i + 1]) + points[i]
        ) {
          hit = !hit;
        }
      }
      if (hit) {
        inside = !isHole;
      }
    }
    return inside;
  };
}

/** проверка: точка у достопримечательности или на линии вида на неё */
export function createLandmarkTest(originX: number, originY: number) {
  const nearCapsules = workerCityState.viewCorridors.filter(
    (capsule) =>
      Math.max(capsule[0], capsule[2]) > originX - 9 &&
      Math.min(capsule[0], capsule[2]) < originX + TILE_SIZE + 9 &&
      Math.max(capsule[1], capsule[3]) > originY - 9 &&
      Math.min(capsule[1], capsule[3]) < originY + TILE_SIZE + 9,
  );
  const nearCircles = workerCityState.extraClearSpots.filter(
    (circle) =>
      circle[0] > originX - 40 && circle[0] < originX + TILE_SIZE + 40 && circle[1] > originY - 40 && circle[1] < originY + TILE_SIZE + 40,
  );
  return (x: number, y: number) => {
    for (const circle of nearCircles) {
      if (vectorLength(x - circle[0], y - circle[1]) < circle[2] + 1.6) {
        return true;
      }
    }
    for (const [ax, ay, bx, by] of nearCapsules) {
      const dx = ax - bx;
      const dy = ay - by;
      const lengthSq = dx * dx + dy * dy || 1;
      const t = Math.max(0, Math.min(1, ((x - bx) * dx + (y - by) * dy) / lengthSq));
      if (vectorLength(bx + dx * t - x, by + dy * t - y) < 4.4 - 1 * t) {
        return true;
      }
    }
    return false;
  };
}
