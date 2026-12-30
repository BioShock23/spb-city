import { buildTrafficSignals } from '../../../shared/traffic/signals.ts';
import { elevatedRoadsByTile, isWaterAt, roadsByTile } from '../../city/ground-height.ts';
import { createWaterObstacleTest } from '../../city/water-obstacles.ts';
import { tileStreamingState } from '../../tiles/tile-streaming.ts';
import { nodeKey } from '../../traffic/cars.ts';
import { streetTrafficState } from '../../traffic/street-traffic.ts';
import { floodState } from '../../water/flood.ts';
import { tilesAlongRoad } from './road-tiles.ts';
import type { Road } from '../../../shared/city/decode/roads-and-water.ts';

function indexRoadByTile(roadsByTile: Map<number, Road[]>, road: Road) {
  for (const tileIndex of tilesAlongRoad(road.points)) {
    let tileRoads = roadsByTile.get(tileIndex);
    if (!tileRoads) {
      roadsByTile.set(tileIndex, (tileRoads = []));
    }
    tileRoads.push(road);
  }
}

/** светофоры и препятствия на воде: нужны транспорту и лодке */
export function setUpRoadRules() {
  streetTrafficState.trafficSignals = buildTrafficSignals(tileStreamingState.city);
  floodState.isWaterBlocked = createWaterObstacleTest({
    city: tileStreamingState.city,
    roads: (tileIndex) => roadsByTile.get(tileIndex),
    skip: new Set(['Дворцовый мост']),
    wet: isWaterAt,
  });
}

/** раскладывает дороги по плиткам и по перекрёсткам, иногда уступая браузеру */
export async function indexRoads(yieldToBrowser: () => Promise<void>) {
  streetTrafficState.roadsByNode = new Map();
  let roadCounter = 0;
  for (const road of tileStreamingState.city.roads) {
    if (!(++roadCounter & 4095)) {
      await yieldToBrowser();
    }
    indexRoadByTile(roadsByTile, road);
    if (road.isBridge || road.z) {
      indexRoadByTile(elevatedRoadsByTile, road);
    }
    if (road.roadClass > 4) {
      continue;
    }
    const pointCount = road.points.length / 2;
    for (let pointIndex = 0; pointIndex < pointCount; pointIndex++) {
      const roadNodeKey = nodeKey(road.points[pointIndex * 2], road.points[pointIndex * 2 + 1]);
      let nodeRoads = streetTrafficState.roadsByNode.get(roadNodeKey);
      if (!nodeRoads) {
        streetTrafficState.roadsByNode.set(roadNodeKey, (nodeRoads = []));
      }
      nodeRoads.push([road, pointIndex]);
    }
  }
}
