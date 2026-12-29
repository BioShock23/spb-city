import { tileIndexAt } from '../../../shared/city/grid.js';
import { lerp } from '../../../shared/math/scalar.js';
import { vectorLength } from '../../../shared/math/vector-length.js';
import { buildTrafficSignals } from '../../../shared/traffic/signals.js';
import { elevatedRoadsByTile, isWaterAt, roadsByTile } from '../../city/ground-height.js';
import { createWaterObstacleTest } from '../../city/water-obstacles.js';
import { tileStreamingState } from '../../tiles/tile-streaming.js';
import { nodeKey } from '../../traffic/cars.js';
import { streetTrafficState } from '../../traffic/street-traffic.js';
import { floodState } from '../../water/flood.js';

/** плитки вдоль дороги с запасом 20 м в стороны */
export function tilesAlongRoad(points) {
  const tileIndexes = new Set();
  for (let i = 0; i < points.length - 2; i += 2) {
    const stepCount = Math.ceil(vectorLength(points[i + 2] - points[i], points[i + 3] - points[i + 1]) / 100) || 1;
    for (let stepIndex = 0; stepIndex <= stepCount; stepIndex++) {
      const x = lerp(points[i], points[i + 2], stepIndex / stepCount);
      const y = lerp(points[i + 1], points[i + 3], stepIndex / stepCount);
      for (const [offsetX, offsetY] of [
        [0, 0],
        [20, 0],
        [-20, 0],
        [0, 20],
        [0, -20],
      ]) {
        tileIndexes.add(tileIndexAt(x + offsetX, y + offsetY));
      }
    }
  }
  return tileIndexes;
}

function indexRoadByTile(roadsByTile, road) {
  for (const tileIndex of tilesAlongRoad(road.p)) {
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
    C: tileStreamingState.city,
    roads: (tileIndex) => roadsByTile.get(tileIndex),
    skip: new Set(['Дворцовый мост']),
    wet: isWaterAt,
  });
}

/** раскладывает дороги по плиткам и по перекрёсткам, иногда уступая браузеру */
export async function indexRoads(yieldToBrowser) {
  streetTrafficState.roadsByNode = new Map();
  let roadCounter = 0;
  for (const road of tileStreamingState.city.R) {
    if (!(++roadCounter & 4095)) {
      await yieldToBrowser();
    }
    indexRoadByTile(roadsByTile, road);
    if (road.br || road.z) {
      indexRoadByTile(elevatedRoadsByTile, road);
    }
    if (road.c > 4) {
      continue;
    }
    const pointCount = road.p.length / 2;
    for (let pointIndex = 0; pointIndex < pointCount; pointIndex++) {
      const roadNodeKey = nodeKey(road.p[pointIndex * 2], road.p[pointIndex * 2 + 1]);
      let nodeRoads = streetTrafficState.roadsByNode.get(roadNodeKey);
      if (!nodeRoads) {
        streetTrafficState.roadsByNode.set(roadNodeKey, (nodeRoads = []));
      }
      nodeRoads.push([road, pointIndex]);
    }
  }
}
