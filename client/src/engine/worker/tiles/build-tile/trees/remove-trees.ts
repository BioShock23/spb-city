import { workerCityState } from '../../worker-city.ts';
import { TILE_SIZE } from '../../../../shared/city/grid.ts';
import { vectorLength } from '../../../../shared/math/vector-length.ts';
import type { TreeParts } from '../trees.ts';

/** убирает деревья из кругов вокруг достопримечательностей */
export function removeTreesAtLandmarks(originX: number, originY: number, trees: number[]) {
  const circles = workerCityState.extraClearSpots.filter(
    (circle) =>
      circle[0] > originX - circle[2] &&
      circle[1] > originY - circle[2] &&
      circle[0] < originX + TILE_SIZE + circle[2] &&
      circle[1] < originY + TILE_SIZE + circle[2],
  );
  if (circles.length) {
    for (let i = trees.length - 4; i >= 0; i -= 4) {
      if (circles.some((circle) => vectorLength(trees[i] + originX - circle[0], originY - trees[i + 1] - circle[1]) < circle[2])) {
        trees.splice(i, 4);
      }
    }
  }
}

/** убирает деревья, стоящие в воде */
export function removeTreesInWater({ tile, trees, originX, originY }: Pick<TreeParts, 'tile' | 'trees' | 'originX' | 'originY'>) {
  const ponds = workerCityState.workerCity.waterByTile.get(tile);
  if (ponds && trees.length) {
    let kept = 0;
    for (let i = 0; i < trees.length; i += 4) {
      const x = trees[i] + originX;
      const y = originY - trees[i + 1];
      let inside = false;
      for (const { outline: points } of ponds) {
        for (let i = 0, j = points.length - 2; i < points.length; j = i, i += 2) {
          if (
            points[i + 1] > y != points[j + 1] > y &&
            x < ((points[j] - points[i]) * (y - points[i + 1])) / (points[j + 1] - points[i + 1]) + points[i]
          ) {
            inside = !inside;
          }
        }
      }
      if (!inside) {
        for (let k = 0; k < 4; k++) {
          trees[kept + k] = trees[i + k];
        }
        kept += 4;
      }
    }
    trees.length = kept;
  }
}

/** убирает деревья, которые проткнули бы полотно моста */
export function removeTreesUnderBridges({ tile, originX, originY, trees }: Pick<TreeParts, 'tile' | 'originX' | 'originY' | 'trees'>) {
  const bridgeSpans = [];
  for (const road of workerCityState.roadsByTileWorkerCity.get(tile) || []) {
    if (road.z && !road.trackLift) {
      const path = road.points;
      const heights = road.z;
      for (let i = 0; i < heights.length - 1; i++) {
        if (heights[i] > 0.1 || heights[i + 1] > 0.1) {
          bridgeSpans.push([
            path[i * 2] - originX,
            originY - path[i * 2 + 1],
            path[i * 2 + 2] - originX,
            originY - path[i * 2 + 3],
            heights[i],
            heights[i + 1],
            road.w / 2 + 0.8,
          ]);
        }
      }
    }
  }
  if (bridgeSpans.length) {
    for (let i = trees.length - 4; i >= 0; i -= 4) {
      if (
        bridgeSpans.some(([ax, ay, bx, by, fromZ, toZ, reach]) => {
          const dx = bx - ax;
          const dy = by - ay;
          const t = Math.max(0, Math.min(1, ((trees[i] - ax) * dx + (trees[i + 1] - ay) * dy) / (dx * dx + dy * dy || 1)));
          return vectorLength(ax + dx * t - trees[i], ay + dy * t - trees[i + 1]) < reach && fromZ + (toZ - fromZ) * t < trees[i + 2] + 1;
        })
      ) {
        trees.splice(i, 4);
      }
    }
  }
}
