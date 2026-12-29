// @ts-nocheck
import { createPlantableTest } from './trees/plantable.ts';
import { plantMappedTrees, plantMarsFieldShrubs, plantGreens } from './trees/park-trees.ts';
import { plantCourtyards, plantYardPlots } from './trees/yard-trees.ts';
import { plantBetweenBlocks, plantLotShrubs } from './trees/district-trees.ts';
import { removeTreesAtLandmarks, removeTreesInWater, removeTreesUnderBridges } from './trees/remove-trees.ts';
import { TILE_SIZE, hash01 } from '../../../shared/city/grid.ts';
import { workerCityState } from '../worker-city.ts';
import { vectorLength } from '../../../shared/math/vector-length.ts';
import { avoidTreeVariant } from '../../landmarks/central-sights.ts';
import { plantMoscowSquare } from '../../landmarks/outer-landmarks.ts';
import { tileTouchesBridgeApproach, isOnBridgeApproach } from '../../landmarks/nevsky-bridge.ts';

/** деревья и кусты плитки по четыре числа: место, высота, порода */
export function plantTrees({ originX, originY, groundMask, tile, roadSegments }) {
  const trees = [];
  const isPlantable = createPlantableTest(originX, originY, groundMask);
  const mappedTrees = plantMappedTrees({ tile, originX, originY, roadSegments, trees });
  plantMarsFieldShrubs({ originX, originY, isPlantable, trees });
  const greens = workerCityState.workerCity.greensByTile.get(tile) || [];
  plantGreens({ greens, mappedTrees, originX, originY, isPlantable, trees });
  plantCourtyards({ tile, originX, originY, trees });
  plantYardPlots({ tile, originX, originY, trees });
  plantBetweenBlocks({ tile, originX, originY, greens, trees, isPlantable });
  if (vectorLength(originX + 250, originY + 250) < 4200) {
    for (let i = 3; i < trees.length; i += 4) {
      trees[i] = avoidTreeVariant(trees[i]);
    }
  }
  plantLotShrubs({ tile, trees, originX, originY, groundMask });
  plantMoscowSquare(trees, originX, originY, TILE_SIZE, isPlantable, hash01);
  removeTreesAtLandmarks(originX, originY, trees);
  if (tileTouchesBridgeApproach(originX, originY, TILE_SIZE)) {
    for (let i = trees.length - 4; i >= 0; i -= 4) {
      if (isOnBridgeApproach(trees[i] + originX, originY - trees[i + 1], 2.5)) {
        trees.splice(i, 4);
      }
    }
  }
  removeTreesInWater({ tile, trees, originX, originY });
  removeTreesUnderBridges({ tile, originX, originY, trees });
  return trees;
}
