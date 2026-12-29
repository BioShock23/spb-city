import { probeCrossingRoads } from './crossing-roads.ts';
import { vectorLength } from '../../../shared/math/vector-length.ts';
import { bridgeRoadsideWidth } from '../../landmarks/nevsky-bridge.ts';
import type { Road } from '../../../shared/city/decode/roads-and-water.ts';
import type { RoadDeck } from './road-deck.ts';
import type { RoadSegment } from './road-segment.ts';

interface CarriagewayParts {
  deck: RoadDeck;
  segment: RoadSegment;
  road: Road;
  i: number;
  nodeCount: number;
  midX: number;
  midY: number;
}

/** проезжая часть или пешеходная дорожка отрезка, у воды с деформационными швами */
export function addCarriageway({ deck, segment, road, i, nodeCount, midX, midY }: CarriagewayParts) {
  const { isFootway, halfWidth, isWaterBridge, isTroitsky } = deck;
  const { forEachRun, addStrip, nodeAt, nearby, dirX, dirY, startNode, endNode, segmentLength } = segment;
  if (isFootway) {
    forEachRun.out = (start, end, covered) => {
      if (!covered) {
        if (road.wide && road.points[0] < 0) {
          addStrip(start, end, -halfWidth, halfWidth, 0.05, 0, [70, 71, 74]);
        } else {
          addStrip(start, end, -halfWidth, halfWidth, 0.05, 1, [150, 146, 138]);
        }
      }
    };
    forEachRun((t) => {
      const point = nodeAt(t);
      return probeCrossingRoads(road, nearby, point.x, point.y, point.z, 0, 0, dirX, dirY)[0] ? 1 : 0;
    });
  } else if (
    (addStrip(startNode, endNode, -halfWidth, halfWidth, 0.05, 0, [70, 71, 74]),
    isWaterBridge && !isTroitsky && !road.in && segmentLength > 1)
  ) {
    for (const atEnd of [0, 1]) {
      if (i == (atEnd ? nodeCount - 2 : 0)) {
        const endNode2 = atEnd ? endNode : startNode;
        if (
          !nearby.some(
            (segment) =>
              segment[0].isBridge &&
              segment[0].roadClass < 5 &&
              (vectorLength(segment[1] - endNode2.x, segment[2] - endNode2.y) < 0.6 ||
                vectorLength(segment[1] + segment[3] - endNode2.x, segment[2] + segment[4] - endNode2.y) < 0.6),
          )
        ) {
          addStrip(
            nodeAt(atEnd ? 1 - 0.4 / segmentLength : 0.08 / segmentLength),
            nodeAt(atEnd ? 1 - 0.08 / segmentLength : 0.4 / segmentLength),
            -halfWidth,
            halfWidth,
            0.058,
            0,
            [70, 40, 74],
          );
        }
      }
    }
  }
  if (road.in) {
    addStrip(startNode, endNode, halfWidth - 0.05, halfWidth + bridgeRoadsideWidth(road, midX, midY), 0.045, 0, [70, 71, 74]);
  }
}
