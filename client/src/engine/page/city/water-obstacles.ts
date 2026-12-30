import { vectorLength } from '../../shared/math/vector-length.ts';
import { CITY_MIN_X, CITY_MIN_Y, TILE_COLUMNS, TILE_SIZE } from '../../shared/city/grid.ts';
import { isPierExcluded } from '../../shared/city/bridge-piers.ts';
import { hasEmbankmentStairs, railwayBridgeSpan } from '../../shared/city/water-obstacles.ts';
import type { City } from '../../shared/city/decode.ts';
import type { Road } from '../../shared/city/decode/roads-and-water.ts';

/** проверка, занята ли вода спуском или опорой моста */
interface WaterObstacleParts {
  city: City;
  roads: (tileIndex: number) => Road[] | undefined;
  /** мосты, у которых свои опоры */
  skip: Set<string>;
  wet: (x: number, y: number) => boolean;
}

/** стоит ли в воде опора или причал; `list` отдаёт их по плитке, у заглушки до загрузки дорог его нет */
export interface WaterObstacleTest {
  (x: number, y: number, onlyPiers?: number): boolean;
  list?: (tileIndex: number) => number[][];
}

export function createWaterObstacleTest({ city, roads: roadsOfTile, skip: skippedBridgeNames, wet: isWater }: WaterObstacleParts) {
  const obstaclesByTile = new Map<number, number[][]>();
  const nearbyByTile = new Map<number, number[][]>();
  let railwayBridge: ReturnType<typeof railwayBridgeSpan>;
  const addObstacle = (list: number[][], x: number, y: number, directionX: number, directionY: number, halfLength: number, halfWidth: number, isPier: number) =>
    list.push([x, y, directionX, directionY, halfLength, halfWidth, isPier, vectorLength(halfLength, halfWidth)]);
  const obstaclesOfTile = (tileIndex: number) => {
    let obstacles = obstaclesByTile.get(tileIndex);
    if (obstacles) {
      return obstacles;
    }
    obstaclesByTile.set(tileIndex, (obstacles = []));
    const roads = roadsOfTile(tileIndex) || [];
    for (const waterArea of city.waterByTile.get(tileIndex) || []) {
      const outline = waterArea.outline;
      const cornerCount = outline.length / 2;
      for (let edgeIndex = 0; edgeIndex < cornerCount; edgeIndex++) {
        if (waterArea.bankKinds[edgeIndex] != 2 || !hasEmbankmentStairs(outline, edgeIndex, roads)) {
          continue;
        }
        const nextIndex = (edgeIndex + 1) % cornerCount;
        const edgeLength = vectorLength(
          outline[nextIndex * 2] - outline[edgeIndex * 2],
          outline[nextIndex * 2 + 1] - outline[edgeIndex * 2 + 1],
        );
        const directionX = (outline[nextIndex * 2] - outline[edgeIndex * 2]) / edgeLength;
        const directionY = (outline[nextIndex * 2 + 1] - outline[edgeIndex * 2 + 1]) / edgeLength;
        addObstacle(
          obstacles,
          (outline[edgeIndex * 2] + outline[nextIndex * 2]) / 2 - directionY * 2.1,
          (outline[edgeIndex * 2 + 1] + outline[nextIndex * 2 + 1]) / 2 + directionX * 2.1,
          directionX,
          directionY,
          11.1,
          2.2,
          0,
        );
      }
    }
    for (const road of roads) {
      if (
        !road.isBridge ||
        !road.isOverWater ||
        (road.nameIndex && skippedBridgeNames.has(city.names[road.nameIndex - 1])) ||
        city.names[road.nameIndex - 1] == 'Троицкий мост'
      ) {
        continue;
      }
      const points = road.points;
      let roadLength = 0;
      const cumulative = [0];
      for (let i = 2; i < points.length; i += 2) {
        cumulative.push((roadLength += vectorLength(points[i] - points[i - 2], points[i + 1] - points[i - 1])));
      }
      if (roadLength <= 90) {
        continue;
      }
      const spanCount = Math.max(1, Math.round(roadLength / 48));
      const halfDeck = road.w / 2 + (road.roadClass == 6 ? 0 : road.roadClass == 5 ? 0.6 : 2.2);
      for (let pierIndex = 1; pierIndex < spanCount; pierIndex++) {
        const pierOffset = (roadLength * pierIndex) / spanCount;
        let segmentIndex = 0;
        for (; cumulative[segmentIndex + 1] < pierOffset;) {
          segmentIndex++;
        }
        const segmentLength = cumulative[segmentIndex + 1] - cumulative[segmentIndex] || 1;
        const t = (pierOffset - cumulative[segmentIndex]) / segmentLength;
        const directionX = (points[segmentIndex * 2 + 2] - points[segmentIndex * 2]) / segmentLength;
        const directionY = (points[segmentIndex * 2 + 3] - points[segmentIndex * 2 + 1]) / segmentLength;
        const pierX = points[segmentIndex * 2] + (points[segmentIndex * 2 + 2] - points[segmentIndex * 2]) * t;
        const pierY = points[segmentIndex * 2 + 1] + (points[segmentIndex * 2 + 3] - points[segmentIndex * 2 + 1]) * t;
        if (
          Math.floor((pierX - CITY_MIN_X) / TILE_SIZE) + Math.floor((pierY - CITY_MIN_Y) / TILE_SIZE) * TILE_COLUMNS == tileIndex &&
          isWater(pierX, pierY) &&
          !isPierExcluded(road, pierX, pierY)
        ) {
          addObstacle(
            obstacles,
            pierX,
            pierY,
            directionX,
            directionY,
            road.roadClass == 0 ? 1.1 : 1.7,
            road.roadClass == 0 ? Math.min(halfDeck * 0.6, 4.6) : halfDeck + 0.8,
            1,
          );
        }
      }
    }
    railwayBridge ??= railwayBridgeSpan(isWater);
    for (const pierOffset of railwayBridge.piers) {
      const pierX = railwayBridge.startX + railwayBridge.dirX * pierOffset;
      const pierY = railwayBridge.startY + railwayBridge.dirY * pierOffset;
      if (Math.floor((pierX - CITY_MIN_X) / TILE_SIZE) + Math.floor((pierY - CITY_MIN_Y) / TILE_SIZE) * TILE_COLUMNS == tileIndex) {
        addObstacle(obstacles, pierX, pierY, railwayBridge.dirX, railwayBridge.dirY, 3.4, railwayBridge.halfWidth + 2, 1);
      }
    }
    return obstacles;
  };
  const isBlocked = (x: number, y: number, onlyPiers?: number) => {
    const tileIndex = Math.floor((x - CITY_MIN_X) / TILE_SIZE) + Math.floor((y - CITY_MIN_Y) / TILE_SIZE) * TILE_COLUMNS;
    let nearby = nearbyByTile.get(tileIndex);
    if (!nearby) {
      nearby = [];
      const tileMinX = CITY_MIN_X + (tileIndex % TILE_COLUMNS) * TILE_SIZE;
      const tileMinY = CITY_MIN_Y + ((tileIndex / TILE_COLUMNS) | 0) * TILE_SIZE;
      for (let rowOffset = -1; rowOffset < 2; rowOffset++) {
        for (let columnOffset = -1; columnOffset < 2; columnOffset++) {
          for (const obstacle of obstaclesOfTile(tileIndex + columnOffset + rowOffset * TILE_COLUMNS)) {
            if (
              obstacle[0] > tileMinX - obstacle[7] &&
              obstacle[0] < tileMinX + TILE_SIZE + obstacle[7] &&
              obstacle[1] > tileMinY - obstacle[7] &&
              obstacle[1] < tileMinY + TILE_SIZE + obstacle[7]
            ) {
              nearby.push(obstacle);
            }
          }
        }
      }
      nearbyByTile.set(tileIndex, nearby);
    }
    for (const obstacle of nearby) {
      if (onlyPiers && !obstacle[6]) {
        continue;
      }
      const dx = x - obstacle[0];
      const dy = y - obstacle[1];
      if (Math.abs(dx * obstacle[2] + dy * obstacle[3]) < obstacle[4] && Math.abs(dy * obstacle[2] - dx * obstacle[3]) < obstacle[5]) {
        return true;
      }
    }
    return false;
  };
  isBlocked.list = obstaclesOfTile;
  return isBlocked;
}
