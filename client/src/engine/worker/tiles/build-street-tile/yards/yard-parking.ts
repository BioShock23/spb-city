import { workerCityState } from '../../worker-city.ts';
import { listParkingSpots } from '../../district-helpers.ts';
import { TILE_SIZE, hash01 } from '../../../../shared/city/grid.ts';
import { vectorLength } from '../../../../shared/math/vector-length.ts';
import { buildingSeed } from '../../../geometry/buildings/kit.ts';
import { nearestRoad } from '../../tile-geometry.ts';
import type { AddParkedCar, YardParts } from '../yards.ts';

/** стоянки: линии между местами и машины */
export function markParkingLots({ tile, originX, originY, decals, addParkedCar }: Pick<YardParts, 'tile' | 'originX' | 'originY' | 'decals' | 'addParkedCar'>) {
  for (const lot of workerCityState.areasByTile.get(tile) || []) {
    if (lot.kind) {
      continue;
    }
    const stalls = listParkingSpots(lot);
    const markingY = 0.172;
    const isLargeLot = lot.lotLength * lot.w > 3500;
    const addStallLine = (x: number, y: number, dirX: number, dirY: number, halfLength: number) => {
      if (x < originX || x >= originX + TILE_SIZE || y < originY || y >= originY + TILE_SIZE) {
        return;
      }
      const vertexAt = (along: number, across: number) =>
        decals.addVertex(
          x + dirX * along - dirY * across - originX,
          markingY,
          -(y + dirY * along + dirX * across - originY),
          6,
          0,
          1,
          0,
          230,
          230,
          224,
          0,
          0.5,
        );
      decals.quad(vertexAt(-halfLength, 0.06), vertexAt(-halfLength, -0.06), vertexAt(halfLength, -0.06), vertexAt(halfLength, 0.06));
    };
    for (const [x, y, dirX, dirY, hasLine] of stalls) {
      const roll = hash01(Math.round(x * 4), Math.round(y * 4));
      if (hasLine) {
        addStallLine(x + dirY * 1.3, y - dirX * 1.3, dirX, dirY, 2.3);
      }
      if (roll < (isLargeLot ? 0.4 : 0.66)) {
        addParkedCar(
          x + dirX * (roll - 0.3) * 0.6,
          y + dirY * (roll - 0.3) * 0.6,
          dirX * ((roll * 97) % 1 < 0.5 ? 1 : -1),
          dirY * ((roll * 97) % 1 < 0.5 ? 1 : -1),
          roll,
          1,
        );
      }
    }
  }
}

/** машины вдоль дворовых проездов */
export function parkAlongDriveways(tile: number, addParkedCar: AddParkedCar) {
  for (const way of workerCityState.pathsByTile.get(tile) || []) {
    if (way.kind != 3) {
      continue;
    }
    const path = way.path;
    for (let i = 0; i < path.length - 2; i += 2) {
      const dx = path[i + 2] - path[i];
      const dy = path[i + 3] - path[i + 1];
      const segmentLength = vectorLength(dx, dy);
      if (segmentLength < 9) {
        continue;
      }
      const side = hash01(Math.round(path[i]), Math.round(path[i + 1])) < 0.5 ? 1 : -1;
      for (let along = 4; along < segmentLength - 4; along += 5.7) {
        const roll = hash01(Math.round(path[i] * 3) + along, Math.round(path[i + 1] * 3));
        if (!(roll > 0.27)) {
          addParkedCar(
            path[i] + (dx / segmentLength) * along - (dy / segmentLength) * side * 3.2,
            path[i + 1] + (dy / segmentLength) * along + (dx / segmentLength) * side * 3.2,
            (dx / segmentLength) * (roll < 0.135 ? 1 : -1),
            (dy / segmentLength) * (roll < 0.135 ? 1 : -1),
            roll,
          );
        }
      }
    }
  }
}

/** машины у стен домов со двора */
export function parkAlongWalls({ boxes, buildings, tile, segments, addParkedCar }: Pick<YardParts, 'boxes' | 'buildings' | 'tile' | 'segments' | 'addParkedCar'>) {
  for (const [, , , , rings, buildingIndex, tileIndex] of boxes) {
    const style = buildings.style[buildingIndex];
    if (!(tileIndex != tile || (style > 1 && style != 8) || buildings.flags[buildingIndex] & 1)) {
      for (const ring of rings) {
        for (let i = 0; i < ring.length; i += 2) {
          const next = (i + 2) % ring.length;
          const dx = ring[next] - ring[i];
          const dy = ring[next + 1] - ring[i + 1];
          const edgeLength = vectorLength(dx, dy);
          if (edgeLength < 12 || hash01(buildingSeed(buildingIndex), i + 90) > 0.45) {
            continue;
          }
          const nx = dy / edgeLength;
          const ny = -dx / edgeLength;
          if (!nearestRoad(segments, ring[i] + dx / 2 + nx * 3, ring[i + 1] + dy / 2 + ny * 3, 9)) {
            for (let along = 4.5; along < edgeLength - 4; along += 5.6) {
              const roll = hash01(buildingIndex * 3 + i, (along * 7) | 0);
              if (!(roll > 0.3)) {
                addParkedCar(
                  ring[i] + (dx / edgeLength) * along + nx * 2.1,
                  ring[i + 1] + (dy / edgeLength) * along + ny * 2.1,
                  (dx / edgeLength) * (roll < 0.15 ? 1 : -1),
                  (dy / edgeLength) * (roll < 0.15 ? 1 : -1),
                  roll,
                );
              }
            }
          }
        }
      }
    }
  }
}
