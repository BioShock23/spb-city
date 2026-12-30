import { clipperScale } from '../../../geometry/polygon-clipping.ts';
import { buildingHits, isInPond } from '../../ground-mask.ts';
import { isNearPath } from '../../../geometry/roads.ts';
import { tileIndexAt } from '../../../../shared/city/grid.ts';
import type { StreetTileParts } from '../../build-street-tile.ts';

/** ищет, к чему крепить растяжку: стена дома, иначе ставит столб на тротуаре */
export function createWireSupportFinder({ isInTile, originX, originY, blocks, tile, isOnRoadway, ground }: Pick<StreetTileParts, 'isInTile' | 'originX' | 'originY' | 'blocks' | 'tile' | 'isOnRoadway' | 'ground'>) {
  const isOnBlock = (x: number, y: number) => {
    if (!isInTile(x, y)) {
      return true;
    }
    const unitX = (x - originX) * clipperScale;
    const unitY = (y - originY) * clipperScale;
    let inside = false;
    for (const ring of blocks) {
      for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
        const a = ring[i];
        const b = ring[j];
        if (a.Y > unitY != b.Y > unitY && unitX < ((b.X - a.X) * (unitY - a.Y)) / (b.Y - a.Y) + a.X) {
          inside = !inside;
        }
      }
    }
    return inside;
  };
  return (x: number, y: number, z: number, dirX: number, dirY: number, minReach: number, height: number) => {
    const wallHit = buildingHits.ray(tile, x, y, dirX, dirY, minReach + 9, height + 0.5);
    if (wallHit < minReach + 9) {
      return wallHit;
    }
    if (z < 0.6) {
      for (let reach = minReach; reach < minReach + 6; reach += 0.8) {
        const x2 = x + dirX * reach;
        const y2 = y + dirY * reach;
        if (
          isOnRoadway(x2, y2) ||
          !isOnBlock(x2, y2) ||
          isNearPath(tile, x2, y2, 1.7) ||
          isInPond(tileIndexAt(x2, y2), x2, y2) ||
          buildingHits.in(tile, x2, y2)
        ) {
          continue;
        }
        const poleVertex = (dx: number, dy: number, height: number, nx: number, ny: number) =>
          ground.addVertex(x2 + dx - originX, height, -(y2 + dy - originY), 2, nx, 0, -ny, 74, 80, 78, 0, height);
        for (const [ux, uy] of [
          [1, 0],
          [0, 1],
          [-1, 0],
          [0, -1],
        ]) {
          const ax = (ux - uy) * 0.09;
          const ay = (uy + ux) * 0.09;
          const bx = (ux + uy) * 0.09;
          const by = (uy - ux) * 0.09;
          ground.quad(
            poleVertex(bx, by, 0, ux, uy),
            poleVertex(ax, ay, 0, ux, uy),
            poleVertex(ax, ay, height + 0.2, ux, uy),
            poleVertex(bx, by, height + 0.2, ux, uy),
          );
        }
        return reach;
      }
    }
    return 0;
  };
}
