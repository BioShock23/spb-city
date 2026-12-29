import { vectorLength } from '../../../shared/math/vector-length.ts';
import { isTroitskyBridge, isPierExcluded } from '../../../shared/city/bridge-piers.ts';
import { workerCityState } from '../../tiles/worker-city.ts';
import { bridgeDeckDepth } from '../../landmarks/nevsky-bridge.ts';
import type { Road } from '../../../shared/city/decode/roads-and-water.ts';
import type { RoadNode } from './road-nodes.ts';

export type RoadDeck = ReturnType<typeof describeRoadDeck>;

/** ширина, материалы, цвет и толщина полотна дороги или моста */
export function describeRoadDeck(road: Road, roadLength: number) {
  const isFootway = road.roadClass == 6;
  const sidewalk = isFootway
    ? 0
    : road.in && road.isBridge
      ? 3.1
      : road.isBridge
        ? road.roadClass == 5
          ? 0.6
          : road.isOverWater
            ? 2.2
            : 1
        : 0;
  const halfWidth = road.w / 2;
  const outerHalf = halfWidth + sidewalk;
  const archCount =
    road.isOverWater && roadLength > 90
      ? Math.max(1, Math.round(roadLength / 48))
      : road.isOverWater
        ? 1
        : Math.max(1, Math.round(roadLength / 32));
  const isStoneBridge = road.roadClass == 0 || (!isFootway && !road.isOverWater && road.isBridge);
  const isCentral = vectorLength(road.points[0], road.points[1]) < 6500;
  const undersideMaterial = isStoneBridge || !isCentral ? 15 : 2;
  const isWaterBridge = road.isOverWater && !isStoneBridge;
  const isTroitsky = isTroitskyBridge(workerCityState.workerCity, road);
  const deckColor = isTroitsky
    ? [84, 112, 98]
    : isStoneBridge
      ? [172, 172, 168]
      : isFootway
        ? [120, 122, 120]
        : road.isOverWater
          ? [150, 142, 136]
          : [158, 156, 150];
  const sideColor = deckColor;
  const girderBottom = (node: RoadNode) => {
    if (!road.isBridge) {
      return Math.min(-0.2, 0);
    }
    if (road.in) {
      return node.z - bridgeDeckDepth(node.x, node.y);
    }
    if (isTroitsky) {
      return node.z - (isFootway ? 0.9 : 1.25);
    }
    const spanPos = (node.distanceAlong / roadLength) * archCount;
    const fromPier = Math.abs((spanPos % 1) * 2 - 1);
    const thickness = isStoneBridge
      ? isPierExcluded(road, node.x, node.y)
        ? 2.9
        : 2.1
      : road.isOverWater
        ? archCount > 1
          ? 1.1 + 2.4 * fromPier * fromPier
          : Math.min(0.5 + 2.2 * fromPier * fromPier * fromPier, node.z + 2.6)
        : 1.3;
    return road.dry && node.z < 4.35
      ? node.z - 1.3
      : node.z - (isFootway ? Math.min(0.35 + fromPier * fromPier * 0.5, thickness) : thickness);
  };
  return {
    isFootway,
    sidewalk,
    halfWidth,
    outerHalf,
    archCount,
    isStoneBridge,
    isCentral,
    undersideMaterial,
    isWaterBridge,
    isTroitsky,
    deckColor,
    sideColor,
    girderBottom,
  };
}
