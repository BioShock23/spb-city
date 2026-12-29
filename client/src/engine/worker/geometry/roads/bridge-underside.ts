import { addBridgePier } from './bridge-pier.ts';
import { toBridgeLocal, bridgePierStations } from '../../../shared/landmarks/nevsky-bridge.ts';
import { bridgeRoadsideWidth } from '../../landmarks/nevsky-bridge.ts';
import { isPierExcluded } from '../../../shared/city/bridge-piers.ts';
import type { Road } from '../../../shared/city/decode/roads-and-water.ts';
import type { TileMeshBuilder } from '../../tiles/tile-geometry.ts';
import type { RoadDeck } from './road-deck.ts';
import type { RoadSegment } from './road-segment.ts';

interface BridgeUndersideParts {
  deck: RoadDeck;
  segment: RoadSegment;
  road: Road;
  midX: number;
  midY: number;
  mesh: TileMeshBuilder;
  roadLength: number;
  i: number;
  nodeCount: number;
  originX: number;
  originY: number;
}

/** низ моста и его опоры */
export function addBridgeUnderside({ deck, segment, road, midX, midY, mesh, roadLength, i, nodeCount, originX, originY }: BridgeUndersideParts) {
  const { deckColor, girderBottom, halfWidth, outerHalf, undersideMaterial, archCount, isTroitsky } = deck;
  const { startNode, endNode, vertexAt, segmentLength } = segment;
  if (road.isBridge) {
    const downNormal = [0, -1, 0];
    const underColor =
      road.isOverWater && !(road.dry && startNode.z < 4.35) && !(road.in && toBridgeLocal(midX, midY)[0] > -90)
        ? [151, 141, 137]
        : deckColor;
    const bottomA = girderBottom(startNode);
    const bottomB = girderBottom(endNode);
    const rightOffset = road.in ? halfWidth + bridgeRoadsideWidth(road, midX, midY) : outerHalf;
    mesh.quad(
      vertexAt(startNode, rightOffset, bottomA, undersideMaterial, downNormal, underColor, startNode.distanceAlong, rightOffset),
      vertexAt(endNode, rightOffset, bottomB, undersideMaterial, downNormal, underColor, endNode.distanceAlong, rightOffset),
      vertexAt(endNode, -outerHalf, bottomB, undersideMaterial, downNormal, underColor, endNode.distanceAlong, -outerHalf),
      vertexAt(startNode, -outerHalf, bottomA, undersideMaterial, downNormal, underColor, startNode.distanceAlong, -outerHalf),
    );
    const rampStart = road.in && toBridgeLocal(startNode.x, startNode.y)[0];
    const pierDistances = road.in
      ? bridgePierStations.map(
          (along) =>
            startNode.distanceAlong + ((along - (rampStart as number)) / (toBridgeLocal(endNode.x, endNode.y)[0] - (rampStart as number) || 1)) * segmentLength,
        )
      : 0;
    for (let i2 = 0; i2 <= (pierDistances ? pierDistances.length + 1 : archCount); i2++) {
      if (pierDistances && (!i2 || i2 > pierDistances.length)) {
        continue;
      }
      const pierAt = pierDistances ? pierDistances[i2 - 1] : (roadLength * i2) / archCount;
      if (
        pierAt < startNode.distanceAlong ||
        (pierAt >= endNode.distanceAlong && !(!pierDistances && i2 == archCount && i == nodeCount - 2)) ||
        (!pierDistances && road.isOverWater && (i2 == 0 || i2 == archCount))
      ) {
        continue;
      }
      const t = (pierAt - startNode.distanceAlong) / segmentLength;
      const x = startNode.x + (endNode.x - startNode.x) * t;
      const y = startNode.y + (endNode.y - startNode.y) * t;
      if (isTroitsky || isPierExcluded(road, x, y)) {
        continue;
      }
      const pierTop = startNode.z + (endNode.z - startNode.z) * t - 0.9;
      if (pierTop < 1.5 && !road.isOverWater) {
        continue;
      }
      addBridgePier({ segment, deck, road, x, y, pierTop, originX, originY, mesh, underColor });
    }
  }
}
