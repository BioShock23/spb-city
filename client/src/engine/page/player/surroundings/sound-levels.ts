import { vectorLength } from '../../../shared/math/vector-length.ts';
import { tileIndexAt } from '../../../shared/city/grid.ts';
import { isWaterAt, roadsNear } from '../../city/ground-height.ts';
import { countPointsNear, distanceToPolyline } from '../../city/spatial-queries.ts';
import { tiles } from '../../tiles/tile-streaming.ts';
import { floodState } from '../../water/flood.ts';
import { player } from '../placement.ts';

const waterAround = () => {
  let waterAmount = 0;
  for (let directionIndex = 0; directionIndex < 8; directionIndex++) {
    for (const [probeRadius, weight] of [
      [14, 0.09],
      [45, 0.05],
      [120, 0.03],
    ]) {
      if (isWaterAt(player.x + Math.cos(directionIndex * 0.785) * probeRadius, player.y + Math.sin(directionIndex * 0.785) * probeRadius)) {
        waterAmount += weight;
      }
    }
  }

  return waterAmount;
};

const treesAround = () => {
  let treeCount = 0;
  for (let rowOffset = -1; rowOffset < 2; rowOffset++) {
    for (let columnOffset = -1; columnOffset < 2; columnOffset++) {
      const tile = tiles.get(tileIndexAt(player.x + columnOffset * 50, player.y + rowOffset * 50));
      if (!(
        !tile ||
        !tile.trees ||
        (columnOffset && tileIndexAt(player.x + columnOffset * 50, player.y) == tileIndexAt(player.x, player.y)) ||
        (rowOffset && tileIndexAt(player.x, player.y + rowOffset * 50) == tileIndexAt(player.x, player.y))
      )) {
        treeCount += countPointsNear(tile.trees, tile.originX - player.x, tile.originY - player.y);
      }
    }
  }

  return treeCount;
};

const distanceToRoad = () => {
  let roadDistance = 60;
  for (const road of roadsNear(player.x, player.y, 0)) {
    if (!(road.roadClass < 1 || road.roadClass > 2)) {
      roadDistance = distanceToPolyline(road.points, player.x, player.y, roadDistance);
    }
  }

  return roadDistance;
};

/** Что слышно вокруг: вода, деревья и дорога от 0 до 1, расстояние до пушки крепости. */
export interface SoundLevels {
  water: number;
  green: number;
  road: number;
  /** секунд до следующего замера */
  measureDelay: number;
  fort: number;
}

/** что слышно вокруг игрока: вода, деревья, дорога от 0 до 1 и расстояние до пушки крепости */
export function measureSoundLevels(soundLevels: SoundLevels) {
  soundLevels.water = floodState.waterLevel > 0 ? 1 : Math.min(1, waterAround());
  soundLevels.green = Math.min(1, treesAround() / 22);
  soundLevels.road = 1 - distanceToRoad() / 60;
  soundLevels.fort = vectorLength(player.x - 37, player.y - 1240);
}
