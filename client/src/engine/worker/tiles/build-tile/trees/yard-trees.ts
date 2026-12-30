import { workerCityState } from '../../worker-city.ts';
import { vectorLength } from '../../../../shared/math/vector-length.ts';
import { buildingRings } from '../../tile-geometry.ts';
import { hash01, TILE_SIZE } from '../../../../shared/city/grid.ts';
import { buildingSeed } from '../../../geometry/buildings/kit.ts';
import { tileYardPlots } from '../../ground-mask.ts';
import type { TreeParts } from '../trees.ts';

/** деревья в замкнутых дворах старых домов */
export function plantCourtyards({ tile, originX, originY, trees }: Pick<TreeParts, 'tile' | 'originX' | 'originY' | 'trees'>) {
  const buildings = workerCityState.workerCity.buildings;
  const first = buildings.firstInTile[tile];
  const signedDepth = (ring: number[], x: number, y: number) => {
    let inside = false;
    let nearest = 1000000000;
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
    return inside ? nearest : -nearest;
  };
  if (first >= 0) {
    for (let buildingIndex = first; buildingIndex < first + buildings.countInTile[tile]; buildingIndex++) {
      if (buildings.style[buildingIndex] > 1 || buildings.firstRing[buildingIndex + 1] - buildings.firstRing[buildingIndex] < 2) {
        continue;
      }
      const rings = buildingRings(buildingIndex);
      for (let yardIndex = 1; yardIndex < rings.length; yardIndex++) {
        const courtyard = rings[yardIndex];
        let area = 0;
        let minX = 1000000000;
        let minY = 1000000000;
        let maxX = -1000000000;
        let maxY = -1000000000;
        for (let i = 0; i < courtyard.length; i += 2) {
          const j = (i + 2) % courtyard.length;
          area += courtyard[i] * courtyard[j + 1] - courtyard[j] * courtyard[i + 1];
          minX = Math.min(minX, courtyard[i]);
          maxX = Math.max(maxX, courtyard[i]);
          minY = Math.min(minY, courtyard[i + 1]);
          maxY = Math.max(maxY, courtyard[i + 1]);
        }
        area = Math.abs(area / 2);
        if (area < 330 || hash01(buildingSeed(buildingIndex), yardIndex + 60) < 0.3) {
          continue;
        }
        let wanted = Math.min(5, 1 + ((area / 420) | 0));
        for (let attempt = 0; attempt < 14 && wanted; attempt++) {
          const x = minX + (maxX - minX) * hash01(buildingIndex * 7 + attempt, yardIndex + 61);
          const y = minY + (maxY - minY) * hash01(buildingIndex * 5 + attempt, yardIndex + 62);
          if (x < originX || y < originY || x >= originX + TILE_SIZE || y >= originY + TILE_SIZE || signedDepth(courtyard, x, y) < 5.4) {
            continue;
          }
          let isBlocked = false;
          for (let other = first; other < first + buildings.countInTile[tile] && !isBlocked; other++) {
            if (other != buildingIndex && buildings.baseHeightQuarters[other] < 16) {
              const outline = buildingRings(other)[0];
              if (Math.abs(outline[0] - x) < 120 && Math.abs(outline[1] - y) < 120 && signedDepth(outline, x, y) > -3.6) {
                isBlocked = true;
              }
            }
          }
          for (let i = 0; i < trees.length && !isBlocked; i += 4) {
            if (vectorLength(trees[i] + originX - x, -trees[i + 1] + originY - y) < 5) {
              isBlocked = true;
            }
          }
          if (!isBlocked) {
            trees.push(x - originX, -(y - originY), 8 + hash01(buildingIndex + attempt, 63) * 7, hash01(buildingIndex + attempt, 64));
            wanted--;
          }
        }
      }
    }
  }
}

/** деревья и кусты на дворовых площадках */
export function plantYardPlots({ tile, originX, originY, trees }: Pick<TreeParts, 'tile' | 'originX' | 'originY' | 'trees'>) {
  for (const [zoneX, zoneY, angle, halfLength, halfWidth, zoneRoll] of tileYardPlots(tile, originX, originY)) {
    const treeCount = halfLength > 9 ? 3 : halfLength > 6 ? 2 : 1;
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    for (let k = 0; k <= treeCount; k++) {
      const roll = hash01(zoneX * 3 + k, zoneY * 7);
      const along = k < treeCount && treeCount > 1 ? (k / (treeCount - 1) - 0.5) * 2 * (halfLength - 2.4) : (roll - 0.5) * halfLength;
      const across = (hash01(zoneX + k, zoneY * 5) - 0.5) * (halfWidth - 1.6);
      const x = zoneX + cos * along - sin * across - originX;
      const y = zoneY + sin * along + cos * across - originY;
      if (x > 1 && y > 1 && x < TILE_SIZE - 1 && y < TILE_SIZE - 1) {
        trees.push(x, -y, k < treeCount ? 6.5 + roll * 6 : 1.7 + roll * 1.2, roll);
      }
    }
  }
}
