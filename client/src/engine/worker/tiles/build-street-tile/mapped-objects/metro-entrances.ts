import { isAtNewStationSite } from '../../../landmarks/city-landmarks.ts';
import { buildingHits, isInPond } from '../../ground-mask.ts';
import { vectorLength } from '../../../../shared/math/vector-length.ts';
import { hash01, tileIndexAt, TILE_COLUMNS } from '../../../../shared/city/grid.ts';
import { isNearPath } from '../../../geometry/roads.ts';
import type { MappedObjectParts } from '../../build-street-tile.ts';

/** ближайшая к точке метро стена дома: точка на ней, нормаль и масштаб дверей */
function findEntranceWall({ tile, buildings, x, y }: Pick<MappedObjectParts, 'tile' | 'buildings' | 'x' | 'y'>) {
  let wall: number[] | null = null;
  let wallDistance = 1.1;
  for (let i = -1; i < 2; i++) {
    for (let j = -1; j < 2; j++) {
      const tileIndex = tile + j + i * TILE_COLUMNS;
      const first = buildings.firstInTile[tileIndex];
      if (first >= 0) {
        for (let buildingIndex = first; buildingIndex < first + buildings.countInTile[tileIndex]; buildingIndex++) {
          if (
            buildings.baseHeightQuarters[buildingIndex] > 9 ||
            buildings.heightQuarters[buildingIndex] - buildings.baseHeightQuarters[buildingIndex] < 12
          ) {
            continue;
          }
          const from = buildings.ring[buildings.firstRing[buildingIndex]];
          const end = buildings.ring[buildings.firstRing[buildingIndex] + 1];
          if (!(Math.abs(buildings.pointX[from] - x) > 190 || Math.abs(buildings.pointY[from] - y) > 190)) {
            for (let i = from; i < end; i++) {
              const next = i + 1 < end ? i + 1 : from;
              const dx = buildings.pointX[next] - buildings.pointX[i];
              const dy = buildings.pointY[next] - buildings.pointY[i];
              const edgeLength = vectorLength(dx, dy);
              if (edgeLength < 4) {
                continue;
              }
              const along = ((x - buildings.pointX[i]) * dx + (y - buildings.pointY[i]) * dy) / edgeLength;
              if (along < -1 || along > edgeLength + 1) {
                continue;
              }
              const across = Math.abs((x - buildings.pointX[i]) * dy - (y - buildings.pointY[i]) * dx) / edgeLength;
              if (across < wallDistance) {
                wallDistance = across;
                const scale = Math.min(1, (edgeLength - 0.2) / 5.5);
                const clamped = Math.max(2.75 * scale, Math.min(edgeLength - 2.75 * scale, along));
                wall = [
                  buildings.pointX[i] + (dx / edgeLength) * clamped,
                  buildings.pointY[i] + (dy / edgeLength) * clamped,
                  dy / edgeLength,
                  -dx / edgeLength,
                  scale,
                ];
              }
            }
          }
        }
      }
    }
  }
  return wall;
}

/** вход в метро: двери в стене дома, иначе павильон или спуск под землю */
export function placeMetroEntrance({ x, y, findNearestRoad, tile, buildings, instances, isOnRoad, originX, originY, addInstance }: Pick<MappedObjectParts, 'x' | 'y' | 'findNearestRoad' | 'tile' | 'buildings' | 'instances' | 'isOnRoad' | 'originX' | 'originY' | 'addInstance'>) {
  if (isAtNewStationSite(x, y)) {
    return;
  }
  const near = findNearestRoad(x, y, 60);
  const wall = findEntranceWall({ tile, buildings, x, y });
  if (wall) {
    const [x, y, nx, ny, scale] = wall;
    const doors = instances.mdoor;
    let isFree = !buildingHits.in(tile, x + nx * 1.2, y + ny * 1.2) && !isOnRoad(x + nx * 1.6, y + ny * 1.6);
    for (let i = 0; i < doors.length; i += 8) {
      if (vectorLength(doors[i] + originX - x, originY - doors[i + 2] - y) < 6) {
        isFree = false;
      }
    }
    if (isFree) {
      addInstance('mdoor', x, y, 0.15, Math.atan2(nx, -ny), scale, 1, 1, 0);
      const porches = instances.porch;
      for (let i = porches.length - 8; i >= 0; i -= 8) {
        if (vectorLength(porches[i] + originX - x, originY - porches[i + 2] - y) < 9) {
          porches.splice(i, 8);
        }
      }
    }
    if (isFree || wall[4] < 1 || doors.length) {
      return;
    }
  } else if (near && near.distance > near.r.w / 2 + 3 && near.distance < 40) {
    const push = Math.max(0, near.r.w / 2 + 5.6 - near.distance);
    const nx = (x - near.x) / near.distance;
    const ny = (y - near.y) / near.distance;
    const x2 = x + nx * push;
    const y2 = y + ny * push;
    const side = hash01(Math.round(x), Math.round(y)) < 0.5 ? 1 : -1;
    let isFree = true;
    for (let along = -4.6; along < 5; along += 1.5) {
      for (const out of [-2.2, 0, 2.2]) {
        const x = x2 + near.dx * along + nx * out;
        const y = y2 + near.dy * along + ny * out;
        if (buildingHits.in(tile, x, y) || isOnRoad(x, y) || isNearPath(tile, x, y, 2) || isInPond(tileIndexAt(x, y), x, y)) {
          isFree = false;
        }
      }
    }
    for (let i = 0; i < instances.metroStairs.length; i += 8) {
      if (vectorLength(instances.metroStairs[i] + originX - x2, originY - instances.metroStairs[i + 2] - y2) < 11) {
        isFree = false;
      }
    }
    if (isFree) {
      addInstance('metroStairs', x2, y2, 0.15, Math.atan2(near.dx * side, -near.dy * side), 1, 1, 1, 0);
      return;
    }
  }
  let x2 = x;
  let y2 = y;
  if (near) {
    for (let k = 0; k < near.distance && buildingHits.hitsSquare(tile, x2, y2, 1); k++) {
      x2 += (near.x - x) / near.distance;
      y2 += (near.y - y) / near.distance;
    }
  }
  if (!buildingHits.hitsSquare(tile, x2, y2, 1) && !isOnRoad(x2, y2) && !isNearPath(tile, x2, y2, 1.8)) {
    addInstance('metro', x2, y2, 0.15, near ? Math.atan2(near.x - x, -(near.y - y)) : 0, 1, 1, 1, 0);
  }
}
