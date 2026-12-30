import { TILE_COLUMNS, TILE_SIZE } from '../../../../shared/city/grid.ts';
import { buildingRings, nearestRoad } from '../../tile-geometry.ts';
import { workerCityState } from '../../worker-city.ts';
import { isOnBridgeApproach } from '../../../landmarks/nevsky-bridge.ts';
import { vectorLength } from '../../../../shared/math/vector-length.ts';
import { TREE_CLEARINGS, YARD_CLEARINGS } from '../../exclusions.ts';
import type { BuildingBox, YardParts } from '../yards.ts';

/** расстояние от точки до стен дома, внутри дома минус один */
export const signedDistance = (rings: number[][], x: number, y: number) => {
  let inside = false;
  let nearest = 1000000000;
  for (const ring of rings) {
    for (let i = 0, j = ring.length - 2; i < ring.length; j = i, i += 2) {
      const ax = ring[i];
      const ay = ring[i + 1];
      const ex = ring[j] - ax;
      const ey = ring[j + 1] - ay;
      if (ay > y != ring[j + 1] > y && x < (ex * (y - ay)) / ey + ax) {
        inside = !inside;
      }
      let t = ((x - ax) * ex + (y - ay) * ey) / (ex * ex + ey * ey + 0.000001);
      t = t < 0 ? 0 : t > 1 ? 1 : t;
      nearest = Math.min(nearest, vectorLength(ax + ex * t - x, ay + ey * t - y));
    }
  }
  return inside ? -1 : nearest;
};

/** рамки домов плитки и соседей с запасом на ширину машины */
export function collectBuildingBoxes({ tile, buildings, originX, originY }: Pick<YardParts, 'tile' | 'buildings' | 'originX' | 'originY'>) {
  const boxes: BuildingBox[] = [];
  for (const tileIndex of [tile, tile - 1, tile + 1, tile - TILE_COLUMNS, tile + TILE_COLUMNS]) {
    const first = buildings.firstInTile[tileIndex];
    if (!(first === undefined || first < 0)) {
      for (let i = first; i < first + buildings.countInTile[tileIndex]; i++) {
        if (buildings.baseHeightQuarters[i] > 16) {
          continue;
        }
        const rings = buildingRings(i);
        const outline = rings[0];
        let minX = 1000000000;
        let minY = 1000000000;
        let maxX = -1000000000;
        let maxY = -1000000000;
        for (let i = 0; i < outline.length; i += 2) {
          minX = Math.min(minX, outline[i]);
          maxX = Math.max(maxX, outline[i]);
          minY = Math.min(minY, outline[i + 1]);
          maxY = Math.max(maxY, outline[i + 1]);
        }
        if (!(maxX < originX - 4 || minX > originX + TILE_SIZE + 4 || maxY < originY - 4 || minY > originY + TILE_SIZE + 4)) {
          boxes.push([minX - 1.1, minY - 1.1, maxX + 1.1, maxY + 1.1, rings, i, tileIndex]);
        }
      }
    }
  }
  return boxes;
}

/** занимает место под машину, если рядом нет домов, дорог, деревьев, воды и других машин */
export function createCarSpotReserver({ tile, originX, originY, isAtEntrance, segments, ponds, boxes }: Pick<YardParts, 'tile' | 'originX' | 'originY' | 'isAtEntrance' | 'segments' | 'ponds' | 'boxes'>) {
  const mappedTrees = (workerCityState.pointsByTile.get(tile) || []).filter((node: number[]) => node[0] == 0);
  const passagePaths = (workerCityState.passagesByTileWorkerCity.get(tile) || []).map((passage) => passage.path);
  const carGrid = new Map<string, number[][]>();
  return (x: number, y: number, dirX: number, dirY: number) => {
    if (
      isOnBridgeApproach(x, y, 3) ||
      x < originX ||
      x >= originX + TILE_SIZE ||
      y < originY ||
      y >= originY + TILE_SIZE ||
      isAtEntrance(x, y) ||
      nearestRoad(segments, x, y, 1.3)
    ) {
      return false;
    }
    const key = Math.floor(x / 6) + ',' + Math.floor(y / 6);
    for (let i = -1; i < 2; i++) {
      for (let j = -1; j < 2; j++) {
        for (const other of carGrid.get(Math.floor(x / 6) + i + ',' + (Math.floor(y / 6) + j)) || []) {
          const dx = other[0] - x;
          const dy = other[1] - y;
          const along = Math.abs(dx * dirX + dy * dirY);
          const across = Math.abs(dx * dirY - dy * dirX);
          if ((along < 5.2 && across < 2.3) || vectorLength(dx, dy) < 3.4) {
            return false;
          }
        }
      }
    }
    for (const node of mappedTrees) {
      if (vectorLength(node[1] - x, node[2] - y) < 2.6) {
        return false;
      }
    }
    for (const path of passagePaths) {
      for (let i = 0; i < path.length; i += 2) {
        if (vectorLength(path[i] - x, path[i + 1] - y) < 7) {
          return false;
        }
      }
    }
    for (const circle of TREE_CLEARINGS) {
      if (vectorLength(x - circle[0], y - circle[1]) < circle[2] + 3) {
        return false;
      }
    }
    for (const circle of workerCityState.extraClearSpots) {
      if (vectorLength(x - circle[0], y - circle[1]) < circle[2] + 2.4) {
        return false;
      }
    }
    for (const circle of YARD_CLEARINGS) {
      if (vectorLength(x - circle[0], y - circle[1]) < circle[2]) {
        return false;
      }
    }
    for (const pond of ponds) {
      const points = pond.outline;
      let inside = false;
      for (let i = 0, j = points.length - 2; i < points.length; j = i, i += 2) {
        if (
          points[i + 1] > y != points[j + 1] > y &&
          x < ((points[j] - points[i]) * (y - points[i + 1])) / (points[j + 1] - points[i + 1]) + points[i]
        ) {
          inside = !inside;
        }
        if (vectorLength(points[i] - x, points[i + 1] - y) < 5) {
          return false;
        }
      }
      if (inside) {
        return false;
      }
    }
    for (const offset of [-1.7, 0, 1.7]) {
      const x2 = x + dirX * offset;
      const y2 = y + dirY * offset;
      for (const box of boxes) {
        if (x2 > box[0] && x2 < box[2] && y2 > box[1] && y2 < box[3] && signedDistance(box[4], x2, y2) < 1.15) {
          return false;
        }
      }
    }
    if (!carGrid.has(key)) {
      carGrid.set(key, []);
    }
    carGrid.get(key)!.push([x, y]);
    return true;
  };
}
