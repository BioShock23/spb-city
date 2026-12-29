import { createPlantableTest } from './trees/plantable.js';
import { plantMappedTrees, plantMarsFieldShrubs, plantGreens } from './trees/park-trees.js';
import { plantCourtyards, plantYardPlots } from './trees/yard-trees.js';
import { plantBetweenBlocks, plantLotShrubs } from './trees/district-trees.js';
import { removeTreesAtLandmarks, removeTreesInWater, removeTreesUnderBridges } from './trees/remove-trees.js';
import { TILE_SIZE, hash01 } from '../../../shared/city/grid.js';
import { workerCityState } from '../worker-city.js';
import { vectorLength } from '../../../shared/math/vector-length.js';
import { avoidTreeVariant } from '../../landmarks/central-sights.js';
import { plantMoscowSquare } from '../../landmarks/outer-landmarks.js';
import { tileTouchesBridgeApproach, isOnBridgeApproach } from '../../landmarks/nevsky-bridge.js';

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
