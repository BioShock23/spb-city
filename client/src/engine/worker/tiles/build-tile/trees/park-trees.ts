import { workerCityState } from '../../worker-city.ts';
import { TREE_CLEARINGS } from '../../exclusions.ts';
import { vectorLength } from '../../../../shared/math/vector-length.ts';
import { TILE_SIZE, hash01 } from '../../../../shared/city/grid.ts';
import { nearestRoad } from '../../tile-geometry.ts';
import { buildingHits, stripLiftAt } from '../../ground-mask.ts';
import { isInSummerGarden, isNearHedgeOrFountain } from '../../../landmarks/central-sights.ts';
import type { TreeParts } from '../trees.ts';

/** деревья с карты, возвращает их число */
export function plantMappedTrees({ tile, originX, originY, roadSegments, trees }: Pick<TreeParts, 'tile' | 'originX' | 'originY' | 'roadSegments' | 'trees'>) {
  let mappedTrees = 0;
  for (const node of workerCityState.pointsByTile.get(tile) || []) {
    if (
      node[0] == 0 &&
      !TREE_CLEARINGS.some((circle) => vectorLength(node[1] - circle[0], node[2] - circle[1]) < circle[2]) &&
      node[1] >= originX &&
      node[1] < originX + TILE_SIZE &&
      node[2] >= originY &&
      node[2] < originY + TILE_SIZE &&
      !nearestRoad(roadSegments, node[1], node[2], -0.25) &&
      !buildingHits.in(tile, node[1], node[2])
    ) {
      mappedTrees++;
      const lift = stripLiftAt(node[1], node[2]);
      trees.push(
        node[1] - originX,
        -(node[2] - originY),
        lift ? 3.6 + hash01(node[1] * 8, node[2] * 8) * 1.1 : 7 + hash01(node[1] * 8, node[2] * 8) * 8,
        lift ? lift * hash01(node[1], node[2]) : hash01(node[1], node[2]),
      );
    }
  }
  return mappedTrees;
}

/** сирень на Марсовом поле кустами по кругу */
export function plantMarsFieldShrubs({ originX, originY, isPlantable, trees }: Pick<TreeParts, 'originX' | 'originY' | 'isPlantable' | 'trees'>) {
  if (originX < 1010 && originX + TILE_SIZE > 720 && originY < 670 && originY + TILE_SIZE > 350) {
    for (let gy = 350; gy < 670; gy += 15) {
      for (let gx = 720; gx < 1010; gx += 15) {
        const roll = hash01(gx * 3 + 1, gy * 5);
        const centerX = gx + (hash01(gx, gy + 3) - 0.5) * 9;
        const centerY = gy + (hash01(gx + 5, gy) - 0.5) * 9;
        const distance = vectorLength(centerX - 864, centerY - 507);
        if (!(roll > 0.5 || distance < 42 || distance > 165)) {
          for (let k = 0; k < 4 + ((roll * 8) | 0); k++) {
            const angle = k * 2.4 + roll * 9;
            const radius = 0.9 + k * 0.42;
            const x = centerX + Math.cos(angle) * radius * 1.5 - originX;
            const y = centerY + Math.sin(angle) * radius - originY;
            if (
              x > 0 &&
              y > 0 &&
              x < TILE_SIZE &&
              y < TILE_SIZE &&
              isPlantable(x, y) &&
              isPlantable(x + 1.8, y) &&
              isPlantable(x - 1.8, y) &&
              isPlantable(x, y + 1.8) &&
              isPlantable(x, y - 1.8)
            ) {
              let seed = hash01(gx + k * 7, gy + k * 3);
              if ((seed * 97) % 1 <= 0.35) {
                seed = (seed + 0.0042) % 1;
              }
              trees.push(x, -y, 1.9 + hash01(gx + k, gy) * 1.05, seed);
            }
          }
        }
      }
    }
  }
}

/** парки и скверы: сетка деревьев и купы кустов */
export function plantGreens({ greens, mappedTrees, originX, originY, isPlantable, trees }: Pick<TreeParts, 'greens' | 'mappedTrees' | 'originX' | 'originY' | 'isPlantable' | 'trees'>) {
  for (const green of greens) {
    if (green.hole || (green.kind != 2 && green.kind != 3)) {
      continue;
    }
    const points = green.outline;
    let minX = 1000000000;
    let minY = 1000000000;
    let maxX = -1000000000;
    let maxY = -1000000000;
    let area = 0;
    for (let i = 0; i < points.length; i += 2) {
      const j = (i + 2) % points.length;
      area += points[i] * points[j + 1] - points[j] * points[i + 1];
      minX = Math.min(minX, points[i]);
      maxX = Math.max(maxX, points[i]);
      minY = Math.min(minY, points[i + 1]);
      maxY = Math.max(maxY, points[i + 1]);
    }
    area = Math.abs(area / 2);
    if (green.kind == 2 && mappedTrees > 25) {
      continue;
    }
    const spacing = green.kind == 3 ? 7.5 : 11;
    const isInGreen = (x: number, y: number) => {
      let inside = false;
      for (let i = 0, j = points.length - 2; i < points.length; j = i, i += 2) {
        if (
          points[i + 1] > y != points[j + 1] > y &&
          x < ((points[j] - points[i]) * (y - points[i + 1])) / (points[j + 1] - points[i + 1]) + points[i]
        ) {
          inside = !inside;
        }
      }
      return inside;
    };
    for (let gy = Math.floor(minY / spacing) * spacing; gy < maxY; gy += spacing) {
      for (let gx = Math.floor(minX / spacing) * spacing; gx < maxX; gx += spacing) {
        const roll = hash01(gx * 3, gy * 3);
        const shiftRoll = hash01(gx * 5 + 1, gy * 7);
        if (roll < (green.kind == 3 ? 0.12 : 0.4)) {
          const clumpRoll = green.kind == 3 ? roll / 0.12 : roll / 0.4;
          if (clumpRoll < (green.kind == 3 ? 0.7 : 0.16)) {
            for (let k = 0; k < 3; k++) {
              const x = gx + (shiftRoll - 0.5) * spacing * 0.7 + (hash01(gx + k, gy) - 0.5) * 3.4;
              const y = gy + (clumpRoll - 0.5) * spacing * 0.7 + (hash01(gx, gy + k) - 0.5) * 3.4;
              if (
                x > originX &&
                y > originY &&
                x < originX + TILE_SIZE &&
                y < originY + TILE_SIZE &&
                isInGreen(x, y) &&
                isPlantable(x - originX, y - originY) &&
                isPlantable(x - originX + 1.6, y - originY) &&
                isPlantable(x - originX - 1.6, y - originY) &&
                isPlantable(x - originX, y - originY + 1.6) &&
                isPlantable(x - originX, y - originY - 1.6) &&
                !isInSummerGarden(x, y)
              ) {
                trees.push(x - originX, -(y - originY), 1.7 + hash01(gx * 7 + k, gy) * 1.25, hash01(gx + k * 3, gy * 3));
              }
            }
          }
          continue;
        }
        const x = gx + (roll - 0.5) * spacing * 0.9;
        const y = gy + (shiftRoll - 0.5) * spacing * 0.9;
        if (!(
          x < originX ||
          y < originY ||
          x >= originX + TILE_SIZE ||
          y >= originY + TILE_SIZE ||
          !isInGreen(x, y) ||
          !isPlantable(x - originX, y - originY) ||
          (isInSummerGarden(x, y) && (green.kind == 2 || isNearHedgeOrFountain(x, y, 2.2)))
        )) {
          trees.push(x - originX, -(y - originY), 8 + shiftRoll * 9, roll);
        }
      }
    }
  }
}
