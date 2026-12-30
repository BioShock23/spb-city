import { workerCityState } from '../worker-city.ts';
import { parkingSide } from '../../../shared/traffic/lanes.ts';
import { parkingOccupancy } from '../../traffic/parking.ts';
import { vectorLength } from '../../../shared/math/vector-length.ts';
import { hash01, TILE_SIZE } from '../../../shared/city/grid.ts';
import { buildingHits } from '../ground-mask.ts';
import type { StreetTileParts } from '../build-street-tile.ts';

/** машины у тротуара вдоль дорог */
export function parkAlongRoads({ tile, roads, isAtEntrance, isInPark, isNearLandmark, originX, originY, cars }: Pick<StreetTileParts, 'tile' | 'roads' | 'isAtEntrance' | 'isInPark' | 'isNearLandmark' | 'originX' | 'originY' | 'cars'>) {
  const stopNodes = (workerCityState.pointsByTile.get(tile) || []).filter((node: number[]) => node[0] == 2 || node[0] == 3);
  for (const road of roads) {
    const parkingSides = parkingSide(road);
    if (!parkingSides) {
      continue;
    }
    const path = road.points;
    const density = parkingOccupancy(workerCityState.workerCity, road);
    for (let i = 0; i < path.length - 2; i += 2) {
      const dx = path[i + 2] - path[i];
      const dy = path[i + 3] - path[i + 1];
      const segmentLength = vectorLength(dx, dy);
      if (!(segmentLength < 17)) {
        for (const side of parkingSides == 2 ? [1, -1] : [parkingSides]) {
          for (let along = 8.5; along < segmentLength - 8; along += 5.9) {
            const roll = hash01(road.index * 7 + i, along * 3 + side);
            if (roll > density || hash01(road.index * 5 + side, (along / 34) | 0) > 0.88) {
              continue;
            }
            const x = path[i] + (dx / segmentLength) * along - (dy / segmentLength) * side * (road.w / 2 - 1.05);
            const y = path[i + 1] + (dy / segmentLength) * along + (dx / segmentLength) * side * (road.w / 2 - 1.05);
            if (!(
              stopNodes.some(
                (node: number[]) =>
                  Math.abs(node[1] - x) < 17 &&
                  Math.abs(node[2] - y) < 17 &&
                  vectorLength(node[1] - x, node[2] - y) < (node[0] == 2 ? 17 : 7),
              ) ||
              isAtEntrance(x, y) ||
              isInPark(x, y) ||
              isNearLandmark(x, y)
            )) {
              if (
                x >= originX &&
                x < originX + TILE_SIZE &&
                y >= originY &&
                y < originY + TILE_SIZE &&
                ![-2, 0, 2].some((offset) => buildingHits.in(tile, x + (dx / segmentLength) * offset, y + (dy / segmentLength) * offset))
              ) {
                cars.push(
                  x - originX,
                  -(y - originY),
                  Math.PI - Math.atan2(dx * (side < 0 ? 1 : -1), dy * (side < 0 ? 1 : -1)) + (roll / density - 0.5) * 0.03,
                  (roll * 37) % 1,
                );
              }
            }
          }
        }
      }
    }
  }
}

/** убирает машины, попавшие в стены */
export function removeCarsInsideBuildings({ cars, tile, originX, originY }: Pick<StreetTileParts, 'cars' | 'tile' | 'originX' | 'originY'>) {
  for (let i = cars.length - 4; i >= 0; i -= 4) {
    if (
      [-1.7, 0, 1.7].some((offset) =>
        buildingHits.in(tile, cars[i] + originX + Math.sin(cars[i + 2]) * offset, originY - cars[i + 1] - Math.cos(cars[i + 2]) * offset),
      )
    ) {
      cars.splice(i, 4);
    }
  }
}
