import { collectNearBuildings } from './near-buildings.ts';
import { workerCityState } from '../../worker-city.ts';
import { TILE_SIZE, hash01 } from '../../../../shared/city/grid.ts';
import { vectorLength } from '../../../../shared/math/vector-length.ts';
import { isSleepingDistrict } from '../../district-helpers.ts';
import type { TreeParts } from '../trees.ts';

/** зелень между многоэтажками и пустыри спальных районов */
export function plantBetweenBlocks({ tile, originX, originY, greens, trees, isPlantable }: Pick<TreeParts, 'tile' | 'originX' | 'originY' | 'greens' | 'trees' | 'isPlantable'>) {
  const { boxes, bigCount } = collectNearBuildings(tile, originX, originY);
  if (bigCount > 2) {
    const lawns = greens.filter((green) => !green.hole && (green.kind == 2 || green.kind == 3));
    const isInRing = (ring: ArrayLike<number>, x: number, y: number) => {
      let inside = false;
      for (let i = 0, j = ring.length - 2; i < ring.length; j = i, i += 2) {
        if (ring[i + 1] > y != ring[j + 1] > y && x < ((ring[j] - ring[i]) * (y - ring[i + 1])) / (ring[j + 1] - ring[i + 1]) + ring[i]) {
          inside = !inside;
        }
      }
      return inside;
    };
    const baseCount = trees.length;
    let added = 0;
    for (let gy = Math.floor(originY / 8) * 8; gy < originY + TILE_SIZE && added < 520; gy += 8) {
      for (let gx = Math.floor(originX / 8) * 8; gx < originX + TILE_SIZE; gx += 8) {
        const roll = hash01(gx * 3 + 7, gy * 3);
        const shiftRoll = hash01(gx * 5 + 1, gy * 7 + 3);
        const density = hash01(Math.floor(gx / 38), Math.floor(gy / 38) + 9);
        if (roll > 0.16 + 0.62 * density) {
          continue;
        }
        const x = gx + (hash01(gx, gy + 5) - 0.5) * 8 * 0.95;
        const y = gy + (shiftRoll - 0.5) * 8 * 0.95;
        if (x < originX || y < originY || x >= originX + TILE_SIZE || y >= originY + TILE_SIZE) {
          continue;
        }
        const localX = x - originX;
        const localY = y - originY;
        if (
          !isPlantable(localX, localY) ||
          !isPlantable(localX + 2.4, localY) ||
          !isPlantable(localX - 2.4, localY) ||
          !isPlantable(localX, localY + 2.4) ||
          !isPlantable(localX, localY - 2.4)
        ) {
          continue;
        }
        let isBlocked = false;
        let isNearBig = false;
        for (const [outline, minX, minY, maxX, maxY, isBig] of boxes) {
          const boxGap = Math.max(minX - x, x - maxX, minY - y, y - maxY);
          if (!(boxGap > 34)) {
            if (isBig) {
              isNearBig = true;
            }
            if (boxGap < 4.5) {
              for (let i = 0, j = outline.length - 2; i < outline.length && !isBlocked; j = i, i += 2) {
                const ex = outline[j] - outline[i];
                const ey = outline[j + 1] - outline[i + 1];
                let t = ((x - outline[i]) * ex + (y - outline[i + 1]) * ey) / (ex * ex + ey * ey + 0.000001);
                t = t < 0 ? 0 : t > 1 ? 1 : t;
                if (vectorLength(outline[i] + ex * t - x, outline[i + 1] + ey * t - y) < 4.5) {
                  isBlocked = true;
                }
              }
            }
            if (!isBlocked && boxGap < 0 && isInRing(outline, x, y)) {
              isBlocked = true;
            }
            if (isBlocked) {
              break;
            }
          }
        }
        if (!(isBlocked || !isNearBig)) {
          for (const lawn of lawns) {
            if (isInRing(lawn.outline, x, y)) {
              isBlocked = true;
              break;
            }
          }
          for (let i = 0; i < baseCount && !isBlocked; i += 4) {
            if (vectorLength(trees[i] - localX, -trees[i + 1] - localY) < 4.5) {
              isBlocked = true;
            }
          }
          if (!isBlocked) {
            trees.push(localX, -localY, 7.5 + shiftRoll * 8.5, hash01(gx, gy));
            added++;
          }
        }
      }
    }
  }
  if (isSleepingDistrict(originX + 250, originY + 250)) {
    const valueNoise = (x: number, y: number) => {
      const cellX = Math.floor(x);
      const cellY = Math.floor(y);
      const fracX = x - cellX;
      const fracY = y - cellY;
      const smoothX = fracX * fracX * (3 - 2 * fracX);
      const smoothY = fracY * fracY * (3 - 2 * fracY);
      const corner = (du: number, dv: number) => hash01(cellX + du + 31, cellY + dv + 57);
      return (
        (corner(0, 0) * (1 - smoothX) + corner(1, 0) * smoothX) * (1 - smoothY) +
        (corner(0, 1) * (1 - smoothX) + corner(1, 1) * smoothX) * smoothY
      );
    };
    const baseCount = trees.length;
    const spacing = 9;
    let added = 0;
    for (let gy = Math.floor(originY / spacing) * spacing; gy < originY + TILE_SIZE && added < 230; gy += spacing) {
      for (let gx = Math.floor(originX / spacing) * spacing; gx < originX + TILE_SIZE; gx += spacing) {
        const roll = hash01(gx * 3 + 17, gy * 3);
        const shiftRoll = hash01(gx * 5 + 11, gy * 7 + 3);
        const density = valueNoise(gx / 75, gy / 75) * 0.65 + valueNoise(gx / 23 + 9, gy / 23) * 0.35;
        if (roll > (density - 0.5) * 2.6) {
          continue;
        }
        const x = gx + (hash01(gx, gy + 15) - 0.5) * spacing;
        const y = gy + (shiftRoll - 0.5) * spacing;
        const localX = x - originX;
        const localY = y - originY;
        if (
          localX < 0 ||
          localY < 0 ||
          localX >= TILE_SIZE ||
          localY >= TILE_SIZE ||
          !isPlantable(localX, localY) ||
          !isPlantable(localX + 4, localY) ||
          !isPlantable(localX - 4, localY) ||
          !isPlantable(localX, localY + 4) ||
          !isPlantable(localX, localY - 4)
        ) {
          continue;
        }
        let isBlocked = false;
        for (const [, minX, minY, maxX, maxY] of boxes) {
          if (Math.max(minX - x, x - maxX, minY - y, y - maxY) < 16) {
            isBlocked = true;
            break;
          }
        }
        for (let i = 0; i < baseCount && !isBlocked; i += 4) {
          if (vectorLength(trees[i] - localX, -trees[i + 1] - localY) < 7) {
            isBlocked = true;
          }
        }
        if (!isBlocked) {
          trees.push(localX, -localY, shiftRoll > 0.72 ? 6 + ((roll * 22) % 7) : 2.4 + shiftRoll * 4, hash01(gx + 5, gy));
          added++;
        }
      }
    }
  }
}

/** живая изгородь у размеченных площадок и кусты вдоль размеченных проездов */
export function plantLotShrubs({ tile, trees, originX, originY, groundMask }: Pick<TreeParts, 'tile' | 'trees' | 'originX' | 'originY' | 'groundMask'>) {
  const plazas = (workerCityState.areasByTile.get(tile) || []).filter((entry) => entry.isExtra);
  if (plazas.length) {
    for (let i = trees.length - 4; i >= 0; i -= 4) {
      if (
        plazas.some((plaza) => {
          const dx = trees[i] + originX - plaza.x;
          const dy = originY - trees[i + 1] - plaza.y;
          const cos = Math.cos(plaza.a);
          const sin = Math.sin(plaza.a);
          return Math.abs(dx * cos + dy * sin) < plaza.lotLength / 2 + 0.8 && Math.abs(dy * cos - dx * sin) < plaza.w / 2 + 0.8;
        })
      ) {
        trees.splice(i, 4);
      }
    }
  }
  const addShrub = (x: number, y: number) => {
    if (!(x <= originX || y <= originY || x >= originX + TILE_SIZE || y >= originY + TILE_SIZE)) {
      for (const [dx, dy] of [
        [0, 0],
        [1.2, 1.2],
        [-1.2, -1.2],
        [1.2, -1.2],
        [-1.2, 1.2],
      ]) {
        const pixelX = (((x + dx - originX) / TILE_SIZE) * 256) | 0;
        const pixelY = 255 - ((((y + dy - originY) / TILE_SIZE) * 256) | 0);
        if (pixelX < 0 || pixelY < 0 || pixelX > 255 || pixelY > 255 || groundMask[(pixelY * 256 + pixelX) * 4] < 200) {
          return;
        }
      }
      trees.push(
        x - originX,
        -(y - originY),
        1.5 + hash01(Math.round(x * 3), Math.round(y * 3)) * 0.9,
        0.075 + hash01(Math.round(x), Math.round(y)) * 0.05,
      );
    }
  };
  for (const plaza of plazas) {
    if (plaza.kind == 1) {
      const cos = Math.cos(plaza.a);
      const sin = Math.sin(plaza.a);
      const side = hash01(Math.round(plaza.x), 7) < 0.5 ? 1 : -1;
      for (let along = -plaza.lotLength / 2; along <= plaza.lotLength / 2; along += 1.7) {
        if (hash01(Math.round(along * 4), Math.round(plaza.y)) > 0.2) {
          addShrub(plaza.x + cos * along - sin * side * (plaza.w / 2 + 2), plaza.y + sin * along + cos * side * (plaza.w / 2 + 2));
        }
      }
    }
  }
  for (const road of workerCityState.pathsByTile.get(tile) || []) {
    if (road.isExtra) {
      const path = road.path;
      const span = vectorLength(path[6] - path[0], path[7] - path[1]);
      const dirX = (path[6] - path[0]) / span;
      const dirY = (path[7] - path[1]) / span;
      if (span > 22) {
        for (let k = 0; k < 6; k++) {
          const roll = hash01(Math.round(path[0]) + k, Math.round(path[1]));
          const along = span * (0.3 + 0.4 * roll);
          const offset = (k % 2 ? 1 : -1) * (3 + ((roll * 47) % 1) * 3.5);
          addShrub(path[0] + dirX * along - dirY * offset, path[1] + dirY * along + dirX * offset);
        }
      }
    }
  }
}
