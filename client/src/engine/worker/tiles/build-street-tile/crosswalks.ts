import { workerCityState } from '../worker-city.ts';
import { TILE_SIZE } from '../../../shared/city/grid.ts';
import { vectorLength } from '../../../shared/math/vector-length.ts';
import type { Road } from '../../../shared/city/decode/roads-and-water.ts';
import type { StreetTileParts } from '../build-street-tile.ts';

/** зебры на ближайшей к точке перехода дороге */
export function addCrosswalks({ tile, originX, originY, roads, decals }: Pick<StreetTileParts, 'tile' | 'originX' | 'originY' | 'roads' | 'decals'>) {
  for (const node of workerCityState.pointsByTile.get(tile) || []) {
    if (node[0] != 3 || node[1] < originX || node[1] >= originX + TILE_SIZE || node[2] < originY || node[2] >= originY + TILE_SIZE) {
      continue;
    }
    let nearest = 3;
    let crossing: [x: number, y: number, dirX: number, dirY: number, halfWidth: number, z: number, isBridge: Road['isBridge']] | null = null;
    for (const road of roads) {
      if (road.roadClass > 4) {
        continue;
      }
      const path = road.points;
      for (let i = 0; i < path.length - 2; i += 2) {
        const dx = path[i + 2] - path[i];
        const dy = path[i + 3] - path[i + 1];
        const lengthSq = dx * dx + dy * dy || 1;
        let t = ((node[1] - path[i]) * dx + (node[2] - path[i + 1]) * dy) / lengthSq;
        t = t < 0 ? 0 : t > 1 ? 1 : t;
        const distance = vectorLength(path[i] + dx * t - node[1], path[i + 1] + dy * t - node[2]);
        if (distance < nearest) {
          const segmentLength = Math.sqrt(lengthSq);
          nearest = distance;
          crossing = [
            path[i] + dx * t,
            path[i + 1] + dy * t,
            dx / segmentLength,
            dy / segmentLength,
            road.w / 2 - 0.2,
            road.z ? road.z[i / 2] * (1 - t) + road.z[i / 2 + 1] * t : 0,
            road.isBridge,
          ];
        }
      }
    }
    if (crossing) {
      const [x, y, dirX, dirY, halfWidth, z, isBridge] = crossing;
      const vertexAt = (along: number, across: number) =>
        decals.addVertex(
          x + dirX * along - dirY * across - originX,
          z + (z > 0.2 ? 0.15 : isBridge ? 0.1 : 0.05),
          -(y + dirY * along + dirX * across - originY),
          6,
          0,
          1,
          0,
          230,
          230,
          224,
          along,
          across,
        );
      decals.quad(vertexAt(-2, halfWidth), vertexAt(-2, -halfWidth), vertexAt(2, -halfWidth), vertexAt(2, halfWidth));
    }
  }
}
